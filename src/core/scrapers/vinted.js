/**
 * Scraper Vinted via Puppeteer + stealth.
 * Stratégie identique à leboncoin : cookies récupérés une fois via page réelle,
 * puis appels API directs.
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

const VINTED_API = 'https://www.vinted.fr/api/v2/catalog/items';

let _browser = null;
let _cookies = null;
let _lastCookieRefresh = 0;
const COOKIE_TTL_MS = 15 * 60 * 1000; // 15 min

async function getBrowser() {
  if (_browser) {
    try { await _browser.version(); return _browser; } catch { _browser = null; _cookies = null; }
  }
  console.log('[vinted] Démarrage du navigateur headless...');
  _browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled', '--disable-dev-shm-usage'],
  });
  _browser.on('disconnected', () => { _browser = null; _cookies = null; });
  return _browser;
}

async function refreshCookies(keyword) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'fr-FR,fr;q=0.9' });
    await page.goto(`https://www.vinted.fr/catalog?search_text=${encodeURIComponent(keyword)}`, {
      waitUntil: 'domcontentloaded', timeout: 30000,
    });
    await new Promise(r => setTimeout(r, 2500));
    const cookies = await page.cookies();
    _cookies = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    _lastCookieRefresh = Date.now();
    console.log('[vinted] Cookies obtenus.');
  } finally {
    await page.close();
  }
}

/**
 * @param {object} params
 * @param {string} params.keyword
 * @param {number} [params.priceMin]
 * @param {number} [params.priceMax]
 * @param {number} [params.limit]
 */
async function search({ keyword, priceMin, priceMax, limit = 96 }) {
  if (!_cookies || Date.now() - _lastCookieRefresh > COOKIE_TTL_MS) {
    await refreshCookies(keyword);
  }

  const params = new URLSearchParams({
    search_text: keyword,
    order: 'newest_first',
    per_page: String(limit),
  });
  if (priceMin) params.set('price_from', String(priceMin));
  if (priceMax) params.set('price_to', String(priceMax));

  const response = await fetch(`${VINTED_API}?${params}`, {
    headers: {
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'fr-FR,fr;q=0.9',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Referer': `https://www.vinted.fr/catalog?search_text=${encodeURIComponent(keyword)}`,
      'X-Requested-With': 'XMLHttpRequest',
      'Cookie': _cookies || '',
    },
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      _cookies = null;
      _lastCookieRefresh = 0;
    }
    const text = await response.text().catch(() => '');
    throw new Error(`Vinted API error ${response.status}: ${text.slice(0, 200)}`);
  }

  const data = await response.json();
  return (data.items || []).map(normalizeItem);
}

function normalizeItem(item) {
  // price peut être un objet { amount, currency_code } ou un string ou un number
  const rawPrice = item.price;
  const price = typeof rawPrice === 'object' && rawPrice !== null
    ? parseFloat(rawPrice.amount || 0)
    : parseFloat(rawPrice || 0);

  return {
    id: String(item.id),
    title: item.title || '',
    price,
    url: item.url || `https://www.vinted.fr/items/${item.id}`,
    imageUrl: item.photo?.url || item.photo?.full_size_url || '',
    location: item.user?.city || '',
    createdAt: item.created_at_ts ? new Date(item.created_at_ts * 1000).toISOString() : null,
  };
}

async function closeBrowser() {
  if (_browser) { await _browser.close(); _browser = null; }
}

module.exports = { search, closeBrowser };
