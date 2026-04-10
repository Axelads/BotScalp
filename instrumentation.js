/**
 * Next.js instrumentation — s'exécute une seule fois au démarrage du serveur.
 * Lance le worker de scraping comme process enfant.
 */
export async function register() {
  // Uniquement côté Node.js (pas dans le runtime Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { spawn } = await import('child_process');
    const path = await import('path');
    const { fileURLToPath } = await import('url');

    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const workerPath = path.join(__dirname, 'worker.js');

    const worker = spawn('node', [workerPath], {
      stdio: 'inherit', // les logs du worker s'affichent dans le même terminal
      env: process.env,
    });

    worker.on('exit', (code) => {
      console.log(`[instrumentation] Worker arrêté (code ${code})`);
    });

    console.log('[instrumentation] Worker de scraping démarré (PID ' + worker.pid + ')');
  }
}
