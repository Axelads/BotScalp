const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve('./botscalp.db');

let _db = null;

function getDb() {
  if (_db) return _db;

  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');

  _db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT    NOT NULL,
      keyword      TEXT    NOT NULL,
      price_min    INTEGER NOT NULL DEFAULT 0,
      price_max    INTEGER NOT NULL DEFAULT 999999,
      location     TEXT    NOT NULL DEFAULT '',
      category_id  INTEGER,
      interval_min INTEGER NOT NULL DEFAULT 5,
      active       INTEGER NOT NULL DEFAULT 1,
      source       TEXT    NOT NULL DEFAULT 'leboncoin',
      created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listings (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id   INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
      listing_id TEXT    NOT NULL,
      title      TEXT    NOT NULL,
      price      INTEGER NOT NULL,
      url        TEXT    NOT NULL,
      image_url  TEXT    NOT NULL DEFAULT '',
      seen_at    TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE(listing_id, agent_id)
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_id   INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
      listing_id TEXT    NOT NULL,
      sent_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Migration : ajouter source si la table existait déjà sans cette colonne
  try {
    _db.exec(`ALTER TABLE agents ADD COLUMN source TEXT NOT NULL DEFAULT 'leboncoin'`);
  } catch {
    // Colonne déjà présente, on ignore
  }

  return _db;
}

// ─── Agents ───────────────────────────────────────────────────────────────────

function getAllAgents() {
  return getDb().prepare('SELECT * FROM agents ORDER BY created_at DESC').all();
}

function getActiveAgents() {
  return getDb().prepare('SELECT * FROM agents WHERE active = 1').all();
}

function getAgentById(id) {
  return getDb().prepare('SELECT * FROM agents WHERE id = ?').get(id);
}

function createAgent({ name, keyword, price_min, price_max, location, category_id, interval_min, source }) {
  const stmt = getDb().prepare(`
    INSERT INTO agents (name, keyword, price_min, price_max, location, category_id, interval_min, source)
    VALUES (@name, @keyword, @price_min, @price_max, @location, @category_id, @interval_min, @source)
  `);
  const result = stmt.run({ name, keyword, price_min, price_max, location: location || '', category_id: category_id || null, interval_min: interval_min || 5, source: source || 'leboncoin' });
  return getAgentById(result.lastInsertRowid);
}

function updateAgent(id, fields) {
  const allowed = ['name', 'keyword', 'price_min', 'price_max', 'location', 'category_id', 'interval_min', 'active', 'source'];
  const updates = Object.keys(fields)
    .filter(k => allowed.includes(k))
    .map(k => `${k} = @${k}`)
    .join(', ');

  if (!updates) return getAgentById(id);

  getDb().prepare(`UPDATE agents SET ${updates} WHERE id = @id`).run({ ...fields, id });
  return getAgentById(id);
}

function deleteAgent(id) {
  return getDb().prepare('DELETE FROM agents WHERE id = ?').run(id);
}

// ─── Listings ─────────────────────────────────────────────────────────────────

function isListingSeen(listingId, agentId) {
  const row = getDb()
    .prepare('SELECT 1 FROM listings WHERE listing_id = ? AND agent_id = ?')
    .get(listingId, agentId);
  return !!row;
}

function saveListing({ agent_id, listing_id, title, price, url, image_url }) {
  const stmt = getDb().prepare(`
    INSERT OR IGNORE INTO listings (agent_id, listing_id, title, price, url, image_url)
    VALUES (@agent_id, @listing_id, @title, @price, @url, @image_url)
  `);
  return stmt.run({ agent_id, listing_id, title, price, url, image_url: image_url || '' });
}

function getRecentListings({ agentId, limit = 20 } = {}) {
  if (agentId) {
    return getDb()
      .prepare('SELECT l.*, a.name as agent_name FROM listings l JOIN agents a ON a.id = l.agent_id WHERE l.agent_id = ? ORDER BY l.seen_at DESC LIMIT ?')
      .all(agentId, limit);
  }
  return getDb()
    .prepare('SELECT l.*, a.name as agent_name FROM listings l JOIN agents a ON a.id = l.agent_id ORDER BY l.seen_at DESC LIMIT ?')
    .all(limit);
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

function saveAlert({ agent_id, listing_id }) {
  return getDb().prepare('INSERT INTO alerts (agent_id, listing_id) VALUES (?, ?)').run(agent_id, listing_id);
}

function getAlertCount(agentId) {
  return getDb().prepare('SELECT COUNT(*) as count FROM alerts WHERE agent_id = ?').get(agentId)?.count || 0;
}

module.exports = {
  getDb,
  getAllAgents,
  getActiveAgents,
  getAgentById,
  createAgent,
  updateAgent,
  deleteAgent,
  isListingSeen,
  saveListing,
  getRecentListings,
  saveAlert,
  getAlertCount,
};
