/** 지면: 표의 짝, 판이 자기 지면을 따르는가, 저장과 #debug. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDebug } from '../src/app/debug.ts';
import { recordRun } from '../src/app/payout.ts';
import { defaultProfile } from '../src/app/profile.ts';
import { decodeRun, encodeRun, summarize } from '../src/app/saved-run.ts';
import { BOSSES } from '../src/data/bosses.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { TICK } from '../src/data/rules.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { STAGES } from '../src/data/stages/index.ts';
import { createRenderer } from '../src/render/index.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { installCanvas } from './canvas.ts';
import { STILL, emptyRun, hold, newRun } from './helpers.ts';

test('지면마다 표가 시각 순서이고, 있는 적과 보스만 나오고, 마지막 사건이 최종 보스다', () => {
  for (const { id, waves, events, opening, finalBoss } of STAGES) {
    const sorted = (times: number[]) => times.every((at, i) => i === 0 || at >= times[i - 1]);
    assert.ok(waves[0].from === 0 && sorted(waves.map((wave) => wave.from)), id);
    assert.ok(sorted(events.map((event) => event.at)), id);
    const known = (enemy: string) => ENEMIES.some((item) => item.id === enemy);
    assert.ok(known(opening.enemy), id);
    assert.ok(
      waves.flatMap((wave) => wave.enemies).every((entry) => known(entry.id)),
      id,
    );
    for (const event of events) {
      if (event.type === 'boss') {
        assert.ok(
          BOSSES.some((boss) => boss.id === event.boss),
          id,
        );
      } else assert.ok(known(event.enemy), id);
    }
    const last = events[events.length - 1];
    assert.ok(last.type === 'boss' && last.boss === finalBoss, id);
  }
});

test('판은 자기 지면의 웨이브와 사건을 따르고, 그 지면의 최종 보스를 잡아야 이긴다', () => {
  assert.equal(newRun().config.stage, 'grid');
  for (const { id, waves, events, finalBoss } of STAGES) {
    const state = newRun({ stage: id });
    Object.assign(state, { time: 899, enemies: [], weapons: [] });
    state.player.invulnerable = Infinity;
    state.director.nextEvent = events.length - 1;
    hold(state, STILL, 61);
    assert.equal(state.enemies.find((enemy) => enemy.rank === 'boss')?.type, finalBoss, id);

    const born = newRun({ stage: id });
    born.weapons = [];
    born.player.invulnerable = Infinity;
    hold(born, STILL, 30 / TICK);
    const types = new Set<string>(born.enemies.map((enemy) => enemy.type));
    assert.deepEqual([...types].sort(), waves[0].enemies.map((entry) => entry.id).sort(), id);

    for (const { id: boss } of BOSSES) {
      const run = emptyRun({ stage: id });
      spawnEnemy(run, boss, 400, 0).hp = 0;
      hold(run, STILL, 1);
      assert.equal(run.status, boss === finalBoss ? 'won' : 'running', `${id} ${boss}`);
    }
  }
});

test('지면이 없는 옛 판은 1지면으로 이어지고, 오선지는 오선지로, 모르는 지면은 골드만 준다', () => {
  const reload = (stage: unknown) => {
    const saved = JSON.parse(encodeRun('id', 'tab', newRun({ stage: 'staff' })));
    saved.state.config.stage = stage;
    saved.summary.stage = stage;
    return decodeRun(JSON.stringify(saved));
  };
  assert.equal(reload(undefined)?.state?.config.stage, 'grid');
  assert.equal(reload(undefined)?.summary.stage, 'grid');
  assert.equal(reload('staff')?.state?.config.stage, 'staff');
  assert.equal(reload('staff')?.summary.stage, 'staff');
  const unknown = reload('nowhere');
  assert.ok(unknown);
  assert.equal(unknown.state, null);
});

test('오선지에서 이겨도 1지면의 덧칠은 열리지 않는다', () => {
  const profile = defaultProfile();
  recordRun(profile, 'a', summarize(newRun({ stage: 'staff' })), true);
  assert.deepEqual(profile.tiers, {});
  recordRun(profile, 'b', summarize(newRun()), true);
  assert.equal(profile.tiers.clerk, 0);
});

test('#debug=staff일 때만 새 판이 오선지다', () => {
  assert.deepEqual(readDebug('#debug=staff'), { open: true, stage: 'staff' });
  assert.deepEqual(readDebug('#debug'), { open: true, stage: 'grid' });
  for (const hash of ['', '#staff', '#debugger=staff', '#play=staff']) {
    assert.deepEqual(readDebug(hash), { open: false, stage: 'grid' }, hash);
  }
});

test('어느 지면의 바탕도 오류 없이 그린다', () => {
  for (const { id } of STAGES) {
    const { canvas } = installCanvas();
    const renderer = createRenderer(canvas);
    renderer.resize(1.5);
    assert.doesNotThrow(() => renderer.draw(emptyRun({ stage: id }), 1, DEFAULT_SETTINGS), id);
  }
});
