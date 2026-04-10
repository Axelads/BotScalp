/**
 * Scraper Amazon.fr via Puppeteer stealth.
 * Amazon applique une protection anti-bot agressive — Puppeteer stealth obligatoire.
 */

const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
puppeteer.use(StealthPlugin());

let _browser = null;

async function getBrowser() {
  if (_browser) {
    try { await _browser.version(); return _browser; } catch { _browser = null; }
  }
  console.log('[amazon] Démarrage du navigateur headless...');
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
 */
async function search({ keyword, priceMin, priceMax }) {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'fr-FR,fr;q=0.9' });

    const params = new URLSearchParams({
      k: keyword,
      s: 'date-desc-rank',
    });
    if (priceMin) params.set('low-price',  String(priceMin));
    if (priceMax) params.set('high-price', String(priceMax));

    const url = `https://www.amazon.fr/s?${params}`;
    console.log(`[amazon] Recherche : ${keyword}`);

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await new Promise(r => setTimeout(r, 2000));

    const rawItems = await page.evaluate(() => {
      const results = [];
      const seen = new Set();
      const cards = document.querySelectorAll('[data-asin]:not([data-asin=""])');

      for (const card of cards) {
        const asin = card.getAttribute('data-asin');
        if (!asin || asin.length < 5 || seen.has(asin)) continue;

        // Ignorer les cartes fantômes (pas d'image produit)
        const img = card.querySelector('img.s-image');
        if (!img) continue;

        seen.add(asin);

        // Titre : alt de l'image (fiable sur tous les layouts Amazon, sponsored ou non)
        // Supprimer le préfixe "Sponsored Ad – " si présent
        const rawAlt = img.alt?.trim() || '';
        const title = rawAlt.replace(/^Sponsored Ad\s*[–-]\s*/i, '');
        if (!title) continue;

        // Lien : priorité /dp/, sinon meilleur lien avec texte, sinon ASIN direct
        const dpLink = card.querySelector(`a[href*="/dp/${asin}"], a[href*="/gp/product/${asin}"]`);
        const fallbackLink = [...card.querySelectorAll('a[href]')].find(
          a => a.textContent?.trim().length > 20 && !a.href.includes('javascript') && !a.href.includes('#')
        );
        const href = dpLink?.href || fallbackLink?.href || '';
        let itemUrl;
        try {
          const parsed = new URL(href);
          itemUrl = parsed.origin + parsed.pathname;
        } catch {
          itemUrl = `https://www.amazon.fr/dp/${asin}`;
        }

        const priceText = card.querySelector('.a-price .a-offscreen')?.textContent?.trim() || '';
        const imageUrl  = img.src || '';

        results.push({ id: asin, title, priceText, url: itemUrl, imageUrl });
      }

      return results;
    });

    return rawItems.map(item => ({
      id:        item.id,
      title:     item.title,
      price:     parseAmazonPrice(item.priceText),
      url:       item.url,
      imageUrl:  item.imageUrl,
      location:  '',
      createdAt: null,
    }));

  } finally {
    await page.close();
  }
}

/** Extrait un nombre flottant depuis un prix Amazon.fr ("€123,45", "123,45 €"…). */
function parseAmazonPrice(text) {
  if (!text) return 0;
  const clean = text.replace(/[€$\s\u00a0]/g, '').replace(',', '.');
  return parseFloat(clean) || 0;
}

async function closeBrowser() {
  if (_browser) { await _browser.close(); _browser = null; }
}

module.exports = { search, closeBrowser };
