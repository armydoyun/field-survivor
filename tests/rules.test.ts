/** 의존 방향과 한 틱의 시간. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { spawnEnemy } from '../src/sim/entities.ts';
import { step } from '../src/sim/index.ts';
import { computeMods } from '../src/sim/mods.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import { emptyRun } from './helpers.ts';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

/** 각 폴더가 import해도 되는 폴더 */
const ALLOWED: Record<string, string[]> = {
  data: ['data'],
  sim: ['data', 'sim'],
  render: ['data', 'sim', 'render'],
  ui: ['data', 'sim', 'ui'],
  audio: ['data', 'sim', 'audio'],
  app: ['data', 'sim', 'render', 'ui', 'audio', 'app'],
};

function sources(): { folder: string; path: string; text: string }[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.ts'))
    .map((path) => ({
      folder: path.split(/[\\/]/)[0],
      path: join(SRC, path),
      text: readFileSync(join(SRC, path), 'utf8'),
    }));
}

test('폴더는 정해진 방향으로만 import한다', () => {
  const files = sources();
  assert.ok(files.length > 0);
  for (const { folder, path, text } of files) {
    for (const [, target] of text.matchAll(/from\s+'([^']+)'/g)) {
      assert.ok(target.startsWith('.'), `${path}: 런타임 의존성 ${target}`);
      const goal = relative(SRC, resolve(dirname(path), target)).split(/[\\/]/)[0];
      assert.ok(ALLOWED[folder].includes(goal), `${path} → ${goal}`);
    }
  }
});

test('적 300 · 발사체 400에서 한 틱이 평균 4ms 이하다', () => {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  const angleOf = (index: number) => (index * Math.PI * 2) / 300;
  for (let index = 0; index < 300; index += 1) {
    const gap = 80 + (index % 10) * 30;
    const enemy = spawnEnemy(
      state,
      index % 2 ? 'dust' : 'bug',
      Math.cos(angleOf(index)) * gap,
      Math.sin(angleOf(index)) * gap,
    );
    enemy.hp = Infinity;
  }
  const fill = () => {
    while (state.shots.length < 400) {
      const angle = state.nextId * 2.4;
      state.shots.push({
        id: state.nextId,
        weapon: 'pencil',
        x: 0,
        y: 0,
        px: 0,
        py: 0,
        radius: 4,
        vx: Math.cos(angle) * 560,
        vy: Math.sin(angle) * 560,
        damage: 1,
        pierce: 3,
        bounce: 0,
        life: 0.8,
        stun: 0,
        push: 0,
        hitIds: [],
        memory: {},
      });
      state.nextId += 1;
    }
  };
  const ticks = 240;
  let spent = 0;
  for (let tick = 0; tick < ticks; tick += 1) {
    fill();
    const start = performance.now();
    step(state, { x: 1, y: 0 });
    spent += performance.now() - start;
  }
  assert.equal(state.enemies.length, 300);
  assert.ok(spent / ticks <= 4, `평균 ${(spent / ticks).toFixed(2)}ms`);
});

test('완성형 무기 넷을 든 채 적 300이어도 한 틱이 평균 4ms 이하다', () => {
  const loadouts = [
    [
      ['pencil', 'B'],
      ['ruler', 'B'],
      ['compass', 'B'],
      ['tack', 'A'],
    ],
    [
      ['band', 'B'],
      ['stapler', 'B'],
      ['marker', 'A'],
      ['plane', 'A'],
    ],
  ] as const;
  for (const loadout of loadouts) {
    const state = emptyRun();
    state.player.invulnerable = Infinity;
    state.weapons = loadout.map(([id, evolution]) => ({ ...newWeapon(id), level: 5, evolution }));
    state.passives = [{ id: 'carbon', level: 2 }];
    state.mods = computeMods(state.config, state.passives);
    for (let index = 0; index < 300; index += 1) {
      const angle = index * 2.4;
      const gap = 60 + (index % 20) * 18;
      const type = index % 2 ? 'dust' : 'clip';
      spawnEnemy(state, type, Math.cos(angle) * gap, Math.sin(angle) * gap).hp = Infinity;
    }
    const ticks = 600;
    let spent = 0;
    for (let tick = 0; tick < ticks; tick += 1) {
      const start = performance.now();
      step(state, { x: tick % 120 < 60 ? 1 : -1, y: 0 });
      spent += performance.now() - start;
    }
    assert.ok(spent / ticks <= 4, `평균 ${(spent / ticks).toFixed(2)}ms`);
  }
});
