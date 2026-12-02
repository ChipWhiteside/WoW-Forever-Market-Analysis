import { loadConfig } from '../config/env.ts';
import { openDb } from '../store/db.ts';
import { BlizzardClient, sleep } from '../blizzard/client.ts';
import { Engine } from './engine.ts';
import { runDailySteps, startupFills } from './dailySteps.ts';
import { startServer } from '../server/server.ts';
import { rebuildIfRulesChanged } from './rebuild.ts';
import { takeInstanceLock } from './instanceLock.ts';
import { ENGINE_CHECK_MS, gameProcesses, runningGame } from './gameGuard.ts';

const POLL_MS = 2 * 60_000;
let lastDailyFailure = 0;

async function main() {
  const cfg = loadConfig();
  const once = process.argv.includes('--once');
  const noServer = process.argv.includes('--no-server');
  const log = (m: string) => console.log(`[${new Date().toISOString()}] ${m}`);
  // Game guard (src/engine/gameGuard.ts): never start work while a listed game runs. The restart loop from
  // npm run setup already waits before starting node; this covers a loop made by an older setup.
  const games = once ? [] : gameProcesses();
  for (let g = runningGame(games), said = false; g; g = runningGame(games)) {
    if (!said) { log(`${g} is running. Waiting for it to close before starting.`); said = true; }
    await sleep(ENGINE_CHECK_MS * 2);
  }
  const db = openDb(cfg.dataDir);
  // One engine per data folder sends alerts. A second one (npm run once, a second --no-server run) still collects.
  const lock = takeInstanceLock(cfg.dataDir);
  if (lock.held) { process.on('exit', lock.release); for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => { lock.release(); process.exit(0); }); }
  else log(`WARNING: another engine${lock.ownerPid ? ` (process ${lock.ownerPid})` : ''} already runs on this data folder. This one collects but sends no Discord alerts.`);
  const client = new BlizzardClient(cfg.clientId, cfg.clientSecret, cfg.region);
  const engine = new Engine(client, db, { dataDir: cfg.dataDir, webhookUrl: lock.held ? cfg.discordWebhookUrl : null, devWebhookUrl: lock.held ? cfg.discordDevWebhookUrl : null, appUrl: `http://localhost:${cfg.port}`, log });
  log(`data in ${cfg.dataDir}`);
  if (games.length) watchForGames(games, engine, log);

  // `npm start` after `npm run setup`: setup already runs the engine in the background. Say so plainly instead of
  // starting a second copy that then crashes on the busy port (Chip, November 30).
  if (!noServer && !once && !lock.held) {
    console.log(`Gold Finder is already running in the background${lock.ownerPid ? ` (process ${lock.ownerPid})` : ''}. Open http://localhost:${cfg.port}. Nothing else to start.`);
    process.exit(0);
  }
  if (!noServer && !once) {
    try { await startServer({ db, engine, client, port: cfg.port, dataDir: cfg.dataDir, log }); }
    catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e;
      console.log(`Port ${cfg.port} is already in use by another program. Close it, or set PORT in .env to a free number, then start again.`);
      process.exit(1);
    }
  }

  if (once) await engine.init();
  else await retry(() => engine.init(), 'house sync', log);

  // When the sale rules change, re-count every stored snapshot with them, so history is never thrown away.
  try { rebuildIfRulesChanged(db, log); } catch (e) { log(`history rebuild failed: ${(e as Error).message}`); }

  // Rebuild plays from the last snapshot right away, so a restart (or an update) never leaves the app
  // empty until the next hourly publish.
  try { await engine.detect(); } catch (e) { log(`startup detect failed: ${(e as Error).message}`); }

  // Each daily step stands alone, so one failing source never blocks the others or the backup (src/engine/dailySteps.ts).
  const daily = async () => {
    if (!engine.dailyDue()) return;
    // Mark done only when every step worked, otherwise the next round retries the whole set.
    if (await runDailySteps(engine, db, client, cfg.dataDir, log)) engine.markDaily();
    else lastDailyFailure = Date.now();
  };
  // Datasets added by an update fill on the first start, not up to a day later.
  await startupFills(engine, db, client, cfg.dataDir, log);
  await daily();
  for (;;) {
    const started = Date.now();
    try { await engine.round(); } catch (e) { log(`round failed: ${(e as Error).message}`); }
    if (once) break;
    if (Date.now() - lastDailyFailure > 30 * 60_000) await daily();
    await sleep(Math.max(5_000, POLL_MS - (Date.now() - started)));
  }
  db.close();
}

/**
 * Stop the whole engine (server included) as soon as a listed game starts. A poll round in progress gets up to a
 * minute to finish its database writes and alert posts; daily steps just stop and rerun later, they are marked done
 * only when every step worked. The restart loop then waits for the game to close.
 */
function watchForGames(games: string[], engine: Engine, log: (m: string) => void) {
  const timer = setInterval(async () => {
    const g = runningGame(games);
    if (!g) return;
    clearInterval(timer);
    log(`${g} started. Stopping Gold Finder until it closes.`);
    const until = Date.now() + 60_000;
    while (engine.busy && Date.now() < until) await sleep(500);
    process.exit(0);
  }, ENGINE_CHECK_MS);
}

async function retry(fn: () => Promise<void>, what: string, log: (m: string) => void) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      log(`${what} failed (${(e as Error).message}), retrying in ${Math.min(10, 1 + i)} min`);
      await sleep(Math.min(10, 1 + i) * 60_000);
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
