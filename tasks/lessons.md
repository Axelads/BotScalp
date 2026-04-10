# BotScalp — Lessons Learned

## L01 — DataDome bloque les requêtes fetch directes sur leboncoin
**Contexte :** Appel `fetch()` vers `api.leboncoin.fr/finder/search` → 403 + redirect captcha.
**Cause :** DataDome analyse les fingerprints HTTP (headers, TLS, ordre des champs) — un fetch Node.js nu est immédiatement détecté.
**Solution :** Puppeteer + `puppeteer-extra-plugin-stealth` pour obtenir les cookies de session via une vraie navigation, puis réutilisation de ces cookies dans les appels API directs. Cookies mis en cache 10 min.
**Règle :** Ne jamais tenter d'appel fetch direct sur leboncoin ou tout site protégé par DataDome/Cloudflare sans passer par Puppeteer stealth d'abord.

---

## L02 — Les URLs leboncoin ne se construisent pas depuis category_name
**Contexte :** URL construite avec `https://www.leboncoin.fr/${ad.category_name}/${ad.list_id}.htm` → 404.
**Cause :** `category_name` est le label humain ("Photo, audio & vidéo") pas le slug URL. L'URL canonique utilise un slug différent.
**Solution :** Utiliser directement `ad.url` fourni par l'API — il contient l'URL complète et correcte (`/ad/photo_audio_video/...`).
**Règle :** Toujours utiliser les champs URL fournis par l'API leboncoin, ne jamais les reconstruire manuellement.

---

## L03 — Le prix Vinted est un objet, pas un nombre
**Contexte :** `parseFloat(item.price)` → NaN dans les listings.
**Cause :** L'API Vinted v2 retourne `price: { amount: "45.00", currency_code: "EUR" }` et non un float.
**Solution :** `typeof rawPrice === 'object' ? parseFloat(rawPrice.amount) : parseFloat(rawPrice)`.
**Règle :** Toujours inspecter la structure brute de l'API avant de normaliser un champ numérique.

---

## L04 — SCSS : `select&` est invalide, `&` doit être en début de sélecteur
**Contexte :** `.input { select& { ... } }` → Build error "& may only be used at the beginning of a compound selector".
**Cause :** En SCSS, `&` représente le sélecteur parent et doit toujours être en position initiale.
**Solution :** Extraire en classe dédiée `.select { ... }` et l'appliquer directement sur l'élément `<select>`.
**Règle :** Ne jamais placer un tag HTML avant `&` dans un nesting SCSS. Préférer une classe dédiée pour les éléments HTML spécifiques.

---

## L05 — `darken()` est deprecated dans Dart Sass moderne
**Contexte :** `darken($color, 8%)` → Warning de deprecation au build.
**Cause :** Les fonctions globales de couleur Sass sont dépréciées depuis Dart Sass 1.80+.
**Solution :** Importer `@use 'sass:color'` et utiliser `color.adjust($color, $lightness: -8%)`.
**Règle :** Toujours utiliser les fonctions du module `sass:color` (`color.adjust`, `color.scale`, `color.mix`) plutôt que les fonctions globales (`darken`, `lighten`, `mix`).

---

## L07 — CSS Modules : ne pas utiliser `--` (double-tiret) dans les noms de classes
**Contexte :** Classes BEM `.statValue--active` dans un CSS Module → hydration error React 19 (mismatch serveur/client).
**Cause :** Les doubles-tirets dans les noms de classes CSS Modules peuvent créer une inconsistance entre le rendu serveur et client dans Next.js 15 + React 19.
**Solution :** Utiliser camelCase : `.statValueActive` au lieu de `.statValue--active`. Accès JS : `styles.statValueActive` au lieu de `styles['statValue--active']`.
**Règle :** Dans les CSS Modules, toujours nommer les variantes en camelCase. Réserver `--` aux variables CSS custom properties uniquement.

---

## L08 — CSS Modules : le sélecteur `:checked + .sibling` est non fiable
**Contexte :** Toggle switch iOS avec `&:checked + .toggleTrack { background: green }` dans un CSS Module → l'état actif ne s'applique pas.
**Cause :** CSS Modules hash chaque classe indépendamment. Les sélecteurs de type `sibling combinator` entre deux classes hashées peuvent ne pas matcher selon la version du loader.
**Solution :** Piloter l'état actif via des classes JSX conditionnelles : `className={isActive ? styles.trackOn : ''}` et définir `.trackOn { background: green }` comme classe top-level.
**Règle :** Dans les CSS Modules, ne jamais utiliser `:checked + .autreClasse` ou `~` entre deux classes locales. Toujours passer par des classes JSX conditionnelles pour les états interactifs.

---

## L09 — Cache navigateur survit au reboot PC — Ctrl+Shift+R obligatoire
**Contexte :** SCSS modifié, `.next` vidé, PC redémarré → le navigateur affiche toujours l'ancien style.
**Cause :** Le cache disque du navigateur survit aux reboots. Next.js dev ne change pas toujours le fingerprint des fichiers CSS entre deux compilations.
**Solution :** `Ctrl+Shift+R` (hard refresh) dans le navigateur pour forcer le rechargement depuis le serveur. Ou cocher "Désactiver le cache" dans DevTools → Réseau.
**Règle :** Après tout changement SCSS, toujours faire Ctrl+Shift+R pour valider visuellement. Ne pas diagnostiquer un "bug de style" sans avoir d'abord confirmé que le nouveau CSS est chargé.

---

## L06 — Cache .next corrompu après modification de modules
**Contexte :** Erreur `cannot find module ./331.js` après refactoring des scrapers.
**Cause :** Next.js conserve des chunks compilés qui référencent d'anciens modules supprimés ou déplacés.
**Solution :** `rm -rf .next` puis relancer `npm run dev`.
**Règle :** Après tout déplacement ou suppression de fichier dans le projet, vider le cache `.next` avant de relancer.

---

## L10 — eBay a migré de `.s-item` vers `.s-card[data-listingid]`
**Contexte :** Scraper eBay avec sélecteur `.s-item` → 0 résultats.
**Cause :** eBay a refondu son layout de recherche en 2024-2025. Les items sont maintenant dans `.s-card[data-listingid]`. Le titre est dans `.s-card__title .su-styled-text`, le prix dans `.s-card__price`.
**Solution :** Utiliser `.s-card[data-listingid]` comme sélecteur de carte, `.s-card__price` pour le prix.
**Règle :** Toujours vérifier les sélecteurs eBay avec un debug Puppeteer avant de déployer. eBay change son layout fréquemment.

---

## L11 — Amazon : le titre est dans l'alt de `img.s-image`, pas dans h2
**Contexte :** Scraper Amazon avec `h2 a span` ou `.a-truncate-full.a-offscreen` → titres manquants ou "TCL"/"XGIMI" (noms de marque seulement) quand les filtres de prix sont activés.
**Cause :** Amazon affiche des layouts différents selon les paramètres (sponsored/non-sponsored, avec/sans filtre prix). La seule balise systématiquement présente est `img.s-image` avec l'alt complet du produit.
**Solution :** `img.s-image` alt attribute, après suppression du préfixe "Sponsored Ad – ". Les cartes fantômes (sans `img.s-image`) doivent être ignorées.
**Règle :** Sur Amazon, toujours utiliser `img.s-image` alt pour le titre. Ne pas se fier à h2 ou aux classes dynamiques (changent selon le layout/A-B testing Amazon).
