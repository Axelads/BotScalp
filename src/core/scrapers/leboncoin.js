/**
 * Scraper leboncoin via Puppeteer + stealth plugin.
 * Stratégie : ouvrir une vraie page leboncoin pour obtenir les cookies DataDome,
 * puis intercepter/réutiliser ces cookies pour faire les appels API JSON directement.
 * Une seule instance browser partagée pour tous les agents.
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

const LBC_API = 'https://api.leboncoin.fr/finder/search';
const LBC_API_KEY = 'ba0c2dad52b3585c9a5b';

let _browser = null;
let _cookies = null; // cookies DataDome valides
let _lastCookieRefresh = 0;
const COOKIE_TTL_MS = 10 * 60 * 1000; // renouveler les cookies toutes les 10 min

async function getBrowser() {
  if (_browser) {
    try {
      // Vérifier que le browser est toujours vivant
      await _browser.version();
      return _browser;
    } catch {
      _browser = null;
      _cookies = null;
    }
  }

  console.log('[scraper] Démarrage du navigateur headless...');
  _browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
    ],
  });

  _browser.on('disconnected', () => {
    _browser = null;
    _cookies = null;
    console.log('[scraper] Navigateur déconnecté, sera relancé au prochain scan.');
  });

  return _browser;
}

/**
 * Ouvre une vraie page leboncoin pour générer les cookies DataDome valides,
 * puis les récupère pour les réutiliser dans les appels API directs.
 */
async function refreshCookies(keyword) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'fr-FR,fr;q=0.9' });

    const searchUrl = `https://www.leboncoin.fr/recherche?text=${encodeURIComponent(keyword)}`;
    console.log('[scraper] Chargement de la page leboncoin pour obtenir les cookies...');

    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // Attendre que DataDome valide la session
    await new Promise(r => setTimeout(r, 2000));

    const cookies = await page.cookies();
    _cookies = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    _lastCookieRefresh = Date.now();

    console.log('[scraper] Cookies DataDome obtenus.');
  } finally {
    await page.close();
  }
}

/**
 * @param {object} params
 * @param {string} params.keyword
 * @param {number} [params.priceMin]
 * @param {number} [params.priceMax]
 * @param {string} [params.location]
 * @param {number} [params.categoryId]
 * @param {number} [params.limit]
 * @returns {Promise<Array>}
 */
async function search({ keyword, priceMin, priceMax, location, categoryId, limit = 35 }) {
  // Renouveler les cookies si expirés ou absents
  if (!_cookies || Date.now() - _lastCookieRefresh > COOKIE_TTL_MS) {
    await refreshCookies(keyword);
  }

  const filters = {
    keywords: { text: keyword },
    enums: { ad_type: ['offer'] },
  };

  if (priceMin != null || priceMax != null) {
    filters.ranges = {
      price: {
        ...(priceMin != null && { min: priceMin }),
        ...(priceMax != null && { max: priceMax }),
      },
    };
  }

  if (categoryId) {
    filters.category = { id: String(categoryId) };
  }

  if (location) {
    filters.location = { city_zipcodes: [{ label: location }] };
  }

  const body = {
    filters,
    sort_by: 'time',
    sort_order: 'desc',
    limit,
    offset: 0,
  };

  const response = await fetch(LBC_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'fr-FR,fr;q=0.9',
      'api_key': LBC_API_KEY,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Origin': 'https://www.leboncoin.fr',
      'Referer': 'https://www.leboncoin.fr/recherche?text=' + encodeURIComponent(keyword),
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-site',
      'Cookie': _cookies || '',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    // Cookies expirés côté serveur → forcer un refresh au prochain appel
    if (response.status === 403) {
      _cookies = null;
      _lastCookieRefresh = 0;
    }
    const text = await response.text().catch(() => '');
    throw new Error(`leboncoin API error ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  return (data.ads || []).map(normalizeAd);
}

function normalizeAd(ad) {
  const imageUrl = ad.images?.thumb_url || ad.images?.small_url || '';
  const price = ad.price?.[0] || 0;

  // L'URL canonique leboncoin utilise /ad/{slug}/{id}.htm
  // On préfère utiliser ad.url si disponible, sinon fallback sur l'id seul
  const url = ad.url
    ? (ad.url.startsWith('http') ? ad.url : `https://www.leboncoin.fr${ad.url}`)
    : `https://www.leboncoin.fr/annonces/offres/ile_de_france/${ad.list_id}.htm`;

  return {
    id: String(ad.list_id),
    title: ad.subject || '',
    price,
    url,
    imageUrl,
    location: [ad.location?.city, ad.location?.zipcode].filter(Boolean).join(' '),
    createdAt: ad.first_publication_date || null,
  };
}

/**
 * Ferme proprement le browser (appelé au shutdown du worker).
 */
async function closeBrowser() {
  if (_browser) {
    await _browser.close();
    _browser = null;
  }
}

module.exports = { search, closeBrowser };
