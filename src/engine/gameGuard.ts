/**
 * Game guard (Chip, December 2): nothing from this project runs on his PC while he plays a game like Valorant.
 * The engine stops itself when a listed game starts, and its restart loop does not start it again until the game
 * closes. The nightly loop exits too. History hours missed while a game runs are gone, the Health page shows them.
 *
 * The list comes from GAME_PROCESSES in .env (comma separated image names), default Valorant.
 */
import { execFileSync } from 'node:child_process';
import { platform } from 'node:os';

export const DEFAULT_GAMES = ['VALORANT-Win64-Shipping.exe', 'VALORANT.exe'];
/** How often the running engine looks for a game, and how often the restart loop looks while one runs. */
export const ENGINE_CHECK_MS = 15_000;
export const LOOP_WAIT_SECONDS = 30;

/** Only plain image names, so a name can never break out of the generated .cmd file. */
const SAFE_NAME = /^[A-Za-z0-9._ -]+$/;

export function gameProcesses(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = env.GAME_PROCESSES;
  if (raw === undefined || raw.trim() === '') return DEFAULT_GAMES;
  if (raw.trim().toLowerCase() === 'none') return [];
  return raw.split(',').map(s => s.trim()).filter(s => s && SAFE_NAME.test(s));
}

/** Image names from `tasklist /FO CSV /NH` (Windows) or `ps -A -o comm=` (Mac, Linux). */
export function parseProcessList(out: string, os: NodeJS.Platform): string[] {
  const names: string[] = [];
  for (const line of out.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    if (os === 'win32') {
      const m = /^"([^"]*)"/.exec(t);
      if (m) names.push(m[1]!);
    } else names.push(t.split('/').pop()!);
  }
  return names;
}

/** The first listed game found among the running processes, or null. Case does not matter, as on Windows. */
export function findGame(running: string[], games: string[]): string | null {
  const set = new Set(running.map(n => n.toLowerCase()));
  return games.find(g => set.has(g.toLowerCase())) ?? null;
}

export function listProcesses(os: NodeJS.Platform = platform()): string[] {
  const out = os === 'win32'
    ? execFileSync('tasklist', ['/FO', 'CSV', '/NH'], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] })
    : execFileSync('ps', ['-A', '-o', 'comm='], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return parseProcessList(out, os);
}

/** The running game, or null. A failed process listing counts as no game, so the engine never stalls on it. */
export function runningGame(games = gameProcesses()): string | null {
  if (games.length === 0) return null;
  try { return findGame(listProcesses(), games); } catch { return null; }
}

/**
 * The Windows restart loop the Startup folder launches. While a listed game runs it only sleeps and looks again,
 * so no node process exists. When the engine stops itself for a game, the loop lands back on the check.
 */
export function engineLoopCmd(o: { projectRoot: string; node: string; cli: string; main: string; log: string; games: string[] }): string {
  const checks = o.games.filter(g => SAFE_NAME.test(g))
    .map(g => `tasklist /NH /FI "IMAGENAME eq ${g}" 2>nul | find /I "${g}" >nul && goto wait`);
  return [
    '@echo off',
    `cd /d "${o.projectRoot}"`,
    ':loop',
    ...checks,
    `"${o.node}" "${o.cli}" "${o.main}" >> "${o.log}" 2>&1`,
    'timeout /t 15 /nobreak > nul',
    'goto loop',
    ':wait',
    `timeout /t ${LOOP_WAIT_SECONDS} /nobreak > nul`,
    'goto loop',
    '',
  ].join('\r\n');
}
