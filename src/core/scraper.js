/**
 * Router de scraping — dispatche vers le bon scraper selon agent.source.
 */

const leboncoin = require('./scrapers/leboncoin');
const vinted    = require('./scrapers/vinted');
const dealabs   = require('./scrapers/dealabs');
const ebay      = require('./scrapers/ebay');
const amazon    = require('./scrapers/amazon');

const SCRAPERS = {
  leboncoin,
  vinted,
  dealabs,
  ebay_com: { search: (p) => ebay.search({ ...p, tld: 'com' }) },
  ebay_fr:  { search: (p) => ebay.search({ ...p, tld: 'fr'  }) },
  amazon,
};

/**
 * Lance une recherche sur la plateforme correspondant à agent.source.
 * @param {object} agent  — ligne de la table agents
 */
async function search(agent) {
  const source = agent.source || 'leboncoin';
  const scraper = SCRAPERS[source];

  if (!scraper) {
    throw new Error(`Source inconnue : "${source}"`);
  }

  return scraper.search({
    keyword:  agent.keyword,
    priceMin: agent.price_min || undefined,
    priceMax: agent.price_max < 999999 ? agent.price_max : undefined,
    location: agent.location || undefined,
    categoryId: agent.category_id || undefined,
  });
}

/**
 * Ferme tous les browsers headless ouverts.
 */
async function closeBrowser() {
  await Promise.allSettled([
    leboncoin.closeBrowser?.(),
    vinted.closeBrowser?.(),
    ebay.closeBrowser?.(),
    amazon.closeBrowser?.(),
  ]);
}

module.exports = { search, closeBrowser };
