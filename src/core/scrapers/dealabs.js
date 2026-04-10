/**
 * Scraper Dealabs via RSS feed.
 * Pas de protection anti-bot — simple fetch XML.
 * Filtre les deals par mot-clé (titre + description) et optionnellement par prix max.
 */

const RSS_URL = 'https://www.dealabs.com/rss';

// Regex pour extraire un prix depuis un texte (ex: "299€", "299 €", "299,99€")
const PRICE_RE = /(\d[\d\s.,]*)\s*€/;

/**
 * @param {object} params
 * @param {string} params.keyword
 * @param {number} [params.priceMax]
 */
async function search({ keyword, priceMax }) {
  const response = await fetch(RSS_URL, {
    headers: {
      'Accept': 'application/rss+xml, application/xml, text/xml',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    },
  });

  if (!response.ok) {
    throw new Error(`Dealabs RSS error ${response.status}`);
  }

  const xml = await response.text();
  const items = parseRSS(xml);

  const keywords = keyword.toLowerCase().split(/\s+/).filter(Boolean);

  return items.filter(item => {
    const text = `${item.title} ${item.description}`.toLowerCase();
    const matchesKeyword = keywords.every(k => text.includes(k));
    if (!matchesKeyword) return false;
    if (priceMax && item.price > 0 && item.price > priceMax) return false;
    return true;
  });
}

function parseRSS(xml) {
  const items = [];
  const itemBlocks = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];

  for (const block of itemBlocks) {
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link');
    const description = extractTag(block, 'description');
    const pubDate = extractTag(block, 'pubDate');
    const guid = extractTag(block, 'guid') || link;

    // Extraire l'image depuis la description HTML
    const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i);
    const imageUrl = imgMatch ? imgMatch[1] : '';

    // Extraire le prix depuis le titre ou la description
    const priceMatch = (title + ' ' + description).match(PRICE_RE);
    const price = priceMatch
      ? parseFloat(priceMatch[1].replace(/[\s]/g, '').replace(',', '.'))
      : 0;

    items.push({
      id: guid || title,
      title: stripHtml(title),
      price,
      url: link,
      imageUrl,
      location: '',
      createdAt: pubDate ? new Date(pubDate).toISOString() : null,
      description: stripHtml(description).slice(0, 200),
    });
  }

  return items;
}

function extractTag(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>|<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
  return match ? (match[1] || match[2] || '').trim() : '';
}

function stripHtml(str) {
  return str.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

module.exports = { search };
