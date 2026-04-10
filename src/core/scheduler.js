/**
 * Scheduler — gère un job node-cron par agent actif.
 * Recharge les agents depuis la DB toutes les minutes pour détecter les changements.
 */

const cron = require('node-cron');
const db = require('./db');
const { search } = require('./scraper');
const { sendAlert } = require('./notifier');

// Map agentId -> cron task en cours
const activeTasks = new Map();

/**
 * Lance la boucle principale du scheduler.
 * Vérifie toutes les 60 secondes si des agents ont été ajoutés/supprimés/modifiés.
 */
function start() {
  console.log('[scheduler] Démarrage...');

  // Premier cycle immédiat
  syncAgents();

  // Resync toutes les 60 secondes
  cron.schedule('* * * * *', syncAgents);

  console.log('[scheduler] En écoute. Ctrl+C pour arrêter.');
}

function syncAgents() {
  const agents = db.getActiveAgents();
  const agentIds = new Set(agents.map(a => a.id));

  // Arrêter les jobs des agents supprimés ou désactivés
  for (const [id, task] of activeTasks.entries()) {
    if (!agentIds.has(id)) {
      task.stop();
      activeTasks.delete(id);
      console.log(`[scheduler] Agent #${id} arrêté.`);
    }
  }

  // Démarrer les nouveaux agents actifs
  for (const agent of agents) {
    if (!activeTasks.has(agent.id)) {
      scheduleAgent(agent);
    }
  }
}

function scheduleAgent(agent) {
  const intervalMin = Math.max(1, agent.interval_min || 5);
  // node-cron ne supporte pas les intervalles < 1min, on utilise */N pour N >= 1
  const cronExpr = intervalMin === 1 ? '* * * * *' : `*/${intervalMin} * * * *`;

  console.log(`[scheduler] Agent #${agent.id} "${agent.name}" → toutes les ${intervalMin} min`);

  // Lancer immédiatement le premier scan
  runScan(agent).catch(e => console.error(`[scheduler] Erreur scan agent #${agent.id}:`, e.message));

  const task = cron.schedule(cronExpr, () => {
    runScan(agent).catch(e => console.error(`[scheduler] Erreur scan agent #${agent.id}:`, e.message));
  });

  activeTasks.set(agent.id, task);
}

async function runScan(agent) {
  const timestamp = new Date().toLocaleTimeString('fr-FR');
  console.log(`[${timestamp}] Scan agent #${agent.id} "${agent.name}" (${agent.keyword})`);

  // Recharger l'agent pour avoir les dernières valeurs (au cas où il aurait été modifié)
  const freshAgent = db.getAgentById(agent.id);
  if (!freshAgent || !freshAgent.active) {
    console.log(`[scheduler] Agent #${agent.id} désactivé, scan annulé.`);
    return;
  }

  const results = await search(freshAgent);

  let newCount = 0;

  for (const listing of results) {
    // Filtre prix côté client (double sécurité)
    if (freshAgent.price_min && listing.price < freshAgent.price_min) continue;
    if (freshAgent.price_max && listing.price > freshAgent.price_max) continue;

    // Vérifier si déjà vu
    if (db.isListingSeen(listing.id, freshAgent.id)) continue;

    // Sauvegarder
    db.saveListing({
      agent_id: freshAgent.id,
      listing_id: listing.id,
      title: listing.title,
      price: listing.price,
      url: listing.url,
      image_url: listing.imageUrl,
    });

    // Envoyer alerte
    db.saveAlert({ agent_id: freshAgent.id, listing_id: listing.id });

    await sendAlert({
      agentName: freshAgent.name,
      title: listing.title,
      price: listing.price,
      url: listing.url,
      location: listing.location,
      imageUrl: listing.imageUrl,
    });

    newCount++;
    console.log(`  → NOUVELLE annonce: "${listing.title}" — ${listing.price}€`);
  }

  if (newCount === 0) {
    console.log(`  → ${results.length} annonce(s) vérifiée(s), aucune nouvelle.`);
  } else {
    console.log(`  → ${newCount} nouvelle(s) annonce(s) trouvée(s) et alertée(s).`);
  }
}

module.exports = { start, runScan };
