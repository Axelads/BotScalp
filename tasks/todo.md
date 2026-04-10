# BotScalp — Task Tracker

## Phase 1 — Setup projet
- [x] Initialisation package.json + dépendances (next, better-sqlite3, node-cron, sass…)
- [x] Configuration next.config.mjs (serverExternalPackages, sassOptions)
- [x] SCSS : _variables.scss, _mixins.scss, _reset.scss
- [x] .env.local (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, NTFY_TOPIC, DB_PATH)

## Phase 2 — Core
- [x] src/core/db.js — SQLite, migrations, CRUD agents/listings/alerts
- [x] src/core/scrapers/leboncoin.js — Puppeteer stealth + API JSON interne
- [x] src/core/scrapers/vinted.js — Puppeteer stealth + API v2
- [x] src/core/scrapers/dealabs.js — RSS feed, pas de bot protection
- [x] src/core/scraper.js — Router multi-plateformes
- [x] src/core/notifier.js — Telegram + ntfy.sh
- [x] src/core/scheduler.js — node-cron, sync agents, runScan

## Phase 3 — API Routes
- [x] app/api/agents/route.js — GET (list), POST (create)
- [x] app/api/agents/[id]/route.js — GET, PUT (update/toggle), DELETE
- [x] app/api/listings/route.js — GET alertes récentes

## Phase 4 — Dashboard UI
- [x] components/AgentCard — carte agent, toggle, edit, delete, badge source
- [x] components/AgentForm — modal iOS (segmented control, grouped fields, bottom sheet)
- [x] components/ListingCard — carte annonce (image, prix, lien, timeAgo)
- [x] app/page.jsx — dashboard complet (agents + alertes, polling 30s)

## Phase 6 — Redesign iOS 26 "Liquid Glass"
- [x] styles/_variables.scss — palette iOS 26 (bleu #0A84FF, vert #30D158, rouge #FF453A), variables glass, font SF Pro
- [x] app/globals.scss — orbes dégradés en fond (bleu top-left, violet bottom-right)
- [x] app/page.module.scss — header sticky glass, stats row (Actifs/Agents/Alertes), layout amélioré
- [x] app/page.jsx — stats row + fix classes camelCase (statValueActive, statValueAlert)
- [x] components/AgentCard — toggle switch iOS pill (JSX classes directes), icônes SVG, glass card
- [x] components/AgentCard/AgentCard.module.scss — .trackOn/.thumbOn pour état actif, glass treatment
- [x] components/AgentForm/AgentForm.module.scss — .segmentActive nested pour fix spécificité hover, glass modal
- [x] components/ListingCard/ListingCard.module.scss — glass treatment, lien pill

## Phase 7 — Nouvelles plateformes
- [x] src/core/scrapers/ebay.js — Puppeteer stealth, paramètre tld ('com' ou 'fr'), tri newest first
- [x] src/core/scrapers/amazon.js — Puppeteer stealth Amazon.fr, extraction via [data-asin] + img.s-image alt
- [x] src/core/scraper.js — 3 nouvelles sources : ebay_com, ebay_fr, amazon
- [x] components/AgentCard — SOURCE_LABELS étendu (🔵 eBay.com, 🟣 eBay.fr, 🟤 Amazon)
- [x] components/AgentForm — SOURCES étendu (6 plateformes, grille 2×3 automatique)

## Phase 8 — Amélioration design
- [x] public/logos/ — 6 SVG logo créés (leboncoin, vinted, dealabs, ebay_com, ebay_fr, amazon)
- [x] components/AgentForm — remplacement emojis couleurs par logos SVG dans la grille de sélection plateforme
- [x] components/AgentCard — remplacement emojis couleurs par logos SVG dans le badge source
- [x] AgentForm.module.scss — .segmentLogo (22px, border-radius 5px)
- [x] AgentCard.module.scss — .sourceLogo (14px) + inline-flex sur .tag pour alignement

## Phase 5 — Worker & intégration
- [x] worker.js — chargement .env.local, démarrage scheduler, graceful shutdown
- [x] instrumentation.js — auto-démarrage worker avec npm run dev
- [x] Scripts npm : dev, worker, dev:all

## Bugs corrigés en cours de route (Phase 7)
- [x] eBay sélecteurs obsolètes — migration .s-item → .s-card[data-listingid] + .s-card__price
- [x] Amazon titres manquants — img.s-image alt remplace h2 a span (layout variable selon filtres)

## Bugs corrigés en cours de route
- [x] DataDome 403 — passage à Puppeteer stealth pour obtenir les cookies
- [x] URLs 404 leboncoin — utilisation de ad.url direct au lieu de category_name concaténé
- [x] Prix NaN Vinted — price est un objet {amount} pas un float
- [x] Build error SCSS `select&` — extraction en classe `.select` séparée
- [x] Build error `darken()` deprecated — remplacé par `color.adjust()`
- [x] Erreur `cannot find module ./331.js` — suppression cache .next
- [x] Hydration error React 19 — classes CSS Modules `--` renommées en camelCase
- [x] Toggle switch état actif invisible — `:checked + sibling` remplacé par classes JSX conditionnelles
- [x] Styles non visibles — cache disque navigateur (fix : Ctrl+Shift+R)

## Review

### Ce qui fonctionne
- Scraping leboncoin, Vinted, Dealabs opérationnel avec déduplication
- Notifications Telegram + ntfy.sh testées et validées
- Dashboard Next.js avec CRUD agents complet
- Worker auto-démarré via instrumentation.js (1 seule commande : `npm run dev`)
- Design iOS 26 "Liquid Glass" : glass morphism, toggle pill, stats row, header sticky, orbes de fond

### Points d'attention
- Les cookies Puppeteer sont en mémoire : si le worker redémarre, un refresh se déclenche automatiquement (2-3s de délai au premier scan)
- Dealabs : le prix est extrait par regex depuis le titre — peut être 0 si le format est inhabituel
- Vinted : pas de filtre localisation (livraison nationale)
- Intervalle minimum conseillé : 5 min pour éviter un ban IP

### Commandes de lancement
```bash
npm run dev        # dashboard + worker (tout-en-un)
npm run worker     # worker seul
npm run dev:all    # via concurrently (alternatif)
```
