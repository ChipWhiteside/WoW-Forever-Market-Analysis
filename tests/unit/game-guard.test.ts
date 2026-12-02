import { describe, it, expect } from 'vitest';
import { DEFAULT_GAMES, engineLoopCmd, findGame, gameProcesses, parseProcessList } from '../../src/engine/gameGuard.ts';

describe('game guard', () => {
  it('defaults to Valorant, reads GAME_PROCESSES, and none turns it off', () => {
    expect(gameProcesses({})).toEqual(DEFAULT_GAMES);
    expect(gameProcesses({ GAME_PROCESSES: ' ' })).toEqual(DEFAULT_GAMES);
    expect(gameProcesses({ GAME_PROCESSES: 'a.exe, b.exe' })).toEqual(['a.exe', 'b.exe']);
    expect(gameProcesses({ GAME_PROCESSES: 'None' })).toEqual([]);
  });

  it('drops names that could break out of the .cmd file', () => {
    expect(gameProcesses({ GAME_PROCESSES: 'ok.exe,bad.exe" & del x,a|b.exe' })).toEqual(['ok.exe']);
  });

  it('parses tasklist CSV and ps output', () => {
    const win = '"System Idle Process","0","Services","0","8 K"\r\n"VALORANT-Win64-Shipping.exe","4120","Console","1","2,104,332 K"\r\n';
    expect(parseProcessList(win, 'win32')).toEqual(['System Idle Process', 'VALORANT-Win64-Shipping.exe']);
    expect(parseProcessList('/usr/bin/node\nbash\n', 'linux')).toEqual(['node', 'bash']);
  });

  it('finds a game case insensitively and ignores the Riot client', () => {
    expect(findGame(['RiotClientServices.exe', 'vgc.exe'], DEFAULT_GAMES)).toBeNull();
    expect(findGame(['explorer.exe', 'valorant-win64-shipping.exe'], DEFAULT_GAMES)).toBe('VALORANT-Win64-Shipping.exe');
    expect(findGame(['Wow.exe'], DEFAULT_GAMES)).toBeNull();
  });

  it('the restart loop checks every game before it starts node, and waits instead', () => {
    const cmd = engineLoopCmd({ projectRoot: 'C:\\p', node: 'C:\\node.exe', cli: 'cli.mjs', main: 'main.ts', log: 'e.log', games: DEFAULT_GAMES });
    const lines = cmd.split('\r\n');
    const nodeAt = lines.findIndex(l => l.startsWith('"C:\\node.exe"'));
    const checks = lines.map((l, i) => [l, i] as const).filter(([l]) => l.startsWith('tasklist'));
    expect(checks).toHaveLength(2);
    for (const [l, i] of checks) { expect(i).toBeLessThan(nodeAt); expect(l).toMatch(/goto wait$/); }
    expect(lines).toContain(':wait');
    expect(lines.indexOf(':loop')).toBeLessThan(checks[0]![1]);
  });
});
