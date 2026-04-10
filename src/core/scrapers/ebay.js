/**
 * Scraper eBay via Puppeteer stealth.
 * Fonctionne pour ebay.com et ebay.fr via le paramètre `tld`.
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

let _browser = null;

async function getBrowser() {
  if (_browser) {
    try { await _browser.version(); return _browser; } catch { _browser = null; }
  }
  console.log('[ebay] Démarrage du navigateur headless...');
  _browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-blink-features=AutomationControlled', '--disable-dev-shm-usage'],
  });
  _browser.on('disconnected', () => { _browser = null; });
  return _browser;
}

/**
 * @param {object} params
 * @param {string} params.keyword
 * @param {number} [params.priceMin]
 * @param {number} [params.priceMax]
 * @param {string} [params.tld]  — 'com' ou 'fr'
 */
async function search({ keyword, priceMin, priceMax, tld = 'fr' }) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    const params = new URLSearchParams({
      _nkw:  keyword,
      _sacat: '0',
      _sop:  '10', // newest first
    });
    if (priceMin) params.set('_udlo', String(priceMin));
    if (priceMax) params.set('_udhi', String(priceMax));

    const url = `https://www.ebay.${tld}/sch/i.html?${params}`;
    console.log(`[ebay.${tld}] Recherche : ${keyword}`);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(r => setTimeout(r, 1500));

    const rawItems = await page.evaluate(() => {
      const results = [];
      // eBay utilise maintenant .s-card avec data-listingid (remplacement de .s-item)
      const cards = document.querySelectorAll('.s-card[data-listingid]');

      for (const card of cards) {
        const id = card.getAttribute('data-listingid');
        if (!id) continue;

        // Titre : premier span de texte dans .s-card__title, ou alt de l'image en fallback
        const title = card.querySelector('.s-card__title .su-styled-text')?.textContent?.trim()
                   || card.querySelector('img.s-card__image')?.alt?.trim();
        if (!title || title === 'Shop on eBay') continue;

        const link     = card.querySelector('a.s-card__link')?.href || '';
        if (!link) continue;

        const priceText = card.querySelector('.s-card__price')?.textContent?.trim() || '';
        const imageUrl  = card.querySelector('img.s-card__image')?.src || '';
        const location  = card.querySelector('[class*="location"]')?.textContent?.trim() || '';

        results.push({ id, title, priceText, url: link, imageUrl, location });
      }

      return results;
    });

    return rawItems.map(item => ({
      id:        item.id,
      title:     item.title,
      price:     parseEbayPrice(item.priceText),
      url:       item.url,
      imageUrl:  item.imageUrl,
      location:  item.location,
      createdAt: null,
    }));

  } finally {
    await page.close();
  }
}

/** Extrait un nombre flottant depuis un texte de prix eBay (multi-format). */
function parseEbayPrice(text) {
  if (!text) return 0;
  // Supprime les symboles monétaires et espaces, garde chiffres + , .
  const clean = text.replace(/[^\d.,]/g, '').trim();
  if (!clean) return 0;
  // "1,234.56" (milliers + décimal anglais) vs "123,45" (décimal français)
  const normalized = clean.includes(',') && clean.includes('.')
    ? clean.replace(',', '')    // "1,234.56" → "1234.56"
    : clean.replace(',', '.');  // "123,45"   → "123.45"
  return parseFloat(normalized) || 0;
}

async function closeBrowser() {
  if (_browser) { await _browser.close(); _browser = null; }
}

module.exports = { search, closeBrowser };
