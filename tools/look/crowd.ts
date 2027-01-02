/** 가장 붐비는 순간: 사건으로 상한까지 찬 적 · 발사체 400. 읽히는지 보고 그리는 시간을 잰다. */
import { SPAWN } from '../../src/data/rules.ts';
import { DEFAULT_SETTINGS } from '../../src/data/settings.ts';
import { createRenderer } from '../../src/render/index.ts';
import type { GameEvent, GameState, StageId } from '../../src/sim/types.ts';
import {
  elite,
  emptyState,
  fire,
  foe,
  hazard,
  join,
  loopEvents,
  pickup,
  shot,
  spread,
  weapon,
  zone,
} from './state.ts';

/** 가장 많이 그리는 설정으로 잰다. */
const SETTINGS = { ...DEFAULT_SETTINGS, allNumbers: true };

const IDS: Record<StageId, readonly string[]> = {
  grid: ['dust', 'dust', 'dust', 'bug', 'clip', 'blot', 'pin', 'smudge'],
  staff: ['dust', 'note', 'dust', 'bug', 'pair', 'pair', 'staccato', 'blot'],
  manuscript: ['dust', 'paren', 'ellipsis', 'bug', 'bang', 'cursive', 'blot', 'dust'],
};
const ELITES: Record<StageId, readonly [string, string]> = {
  grid: ['clip', 'smudge'],
  staff: ['note', 'staccato'],
  manuscript: ['paren', 'cursive'],
};
/** 정예 둘 · 보스 둘을 뺀 일반 적의 수 */
const NORMAL = SPAWN.eventCap - 4;
const circle = (radius: number) => ({ type: 'circle' as const, radius });

/** 이웃한 쌍음표 둘을 보로 잇고, 쉼표 셋과 착지 표시를 더한다. */
function joinPairs(state: GameState): void {
  const heads = state.enemies.filter(({ type }) => type === 'pair');
  for (let index = 0; index + 1 < heads.length; index += 2) join(heads[index], heads[index + 1]);
  for (const enemy of state.enemies) {
    if (enemy.type === 'staccato') enemy.landing = { x: enemy.x * 0.8, y: enemy.y * 0.8 };
  }
  [0, 1, 2].forEach((index) => {
    const at = spread(index + 30, 90, 380);
    state.enemies[index * 8] = foe('rest', at.x, at.y * 0.62);
  });
}

function addFoes(state: GameState): void {
  const ids = IDS[state.config.stage];
  for (let index = 0; index < NORMAL; index += 1) {
    const at = spread(index + 1, 55, 700);
    state.enemies.push(foe(ids[index % ids.length], at.x, at.y * 0.62));
  }
  if (state.config.stage === 'staff') joinPairs(state);
  const elites = ELITES[state.config.stage];
  state.enemies.push(elite(elites[0], -250, -140), elite(elites[1], 300, 160));
  state.enemies.push(foe('spill', 250, -170), foe('shredder', 1200, 500));
  state.enemies[9].warning = { angle: 0.4, length: 300, width: 34, progress: 0.7 };
}

function addShots(state: GameState): void {
  const weapons = ['pencil', 'pencil', 'band', 'stapler', 'plane'] as const;
  for (let index = 0; index < 400; index += 1) {
    const at = spread(index + 500, 30, 660);
    const id = weapons[index % weapons.length];
    state.shots.push(shot(id, at.x, at.y * 0.62, Math.atan2(at.y, at.x), 4));
  }
}

function addZones(state: GameState): void {
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2;
    state.zones.push(
      zone('compass', 'needle', Math.cos(angle) * 90, Math.sin(angle) * 90, circle(10)),
    );
  }
  for (let index = 0; index < 9; index += 1) {
    const at = spread(index + 7, 80, 300);
    state.zones.push(zone('tack', 'tack', at.x, at.y, circle(55)));
  }
  const stripe = { type: 'band' as const, angle: 0.3, length: 220, width: 52 };
  state.zones.push(zone('marker', 'stripe', -330, 80, stripe));
  state.zones.push(zone('marker', 'stripe', 140, 60, stripe));
  state.zones.push(zone('plane', 'blast', -200, -60, circle(70), 0.15, 0.25));
  state.zones.push(zone('tack', 'blast', 150, 90, circle(55), 0.1, 0.25));
}

function addDanger(state: GameState): void {
  for (let index = 0; index < 40; index += 1) {
    const at = spread(index + 200, 60, 520);
    const owner = index % 2 ? 'pin' : 'shredder';
    state.hazards.push(hazard(owner, at.x, at.y * 0.62, circle(6), { isBullet: true }));
  }
  state.hazards.push(hazard('spill', -110, 130, circle(65), { warn: 0.4 }));
  state.hazards.push(hazard('spill', 60, -150, circle(60)));
  const band = { type: 'band' as const, angle: 0, length: 1200, width: 60 };
  state.hazards.push(hazard('shredder', -600, 230, band, { warn: 0.3 }));
}

function crowdState(stage: StageId): GameState {
  const state = emptyState(stage);
  weapon(state, 'compass', null);
  weapon(state, 'tack', 'A');
  weapon(state, 'marker', null);
  weapon(state, 'ruler', null);
  addFoes(state);
  addShots(state);
  addZones(state);
  addDanger(state);
  for (let index = 0; index < 250; index += 1) {
    const at = spread(index + 900, 40, 700);
    state.pickups.push(pickup('xp', at.x, at.y * 0.62));
  }
  state.trail.points = Array.from({ length: 80 }, (_, index) => {
    const angle = (index / 80) * 5.2 - 5.2 + Math.PI / 2;
    return { x: Math.cos(angle) * 90, y: Math.sin(angle) * 90 - 90 };
  });
  state.trail.points.push({ x: 0, y: 0 });
  state.trail.length = 480;
  return state;
}

/** 틱마다 나오는 만큼의 타격 · 처치 */
function busyEvents(state: GameState, tick: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let index = 0; index < 8; index += 1) {
    const enemy = state.enemies[(tick * 8 + index) % NORMAL];
    const { id: target, x, y, radius, angle, type: id } = enemy;
    events.push({ type: 'hit', target, source: 'pencil', x, y, amount: 14 });
    if (index < 2) {
      const kill = { target, source: 'pencil' as const, enemy: id, rank: 'normal' as const };
      events.push({ type: 'kill', ...kill, x, y, radius, angle });
    }
  }
  if (tick % 60 === 0) events.push(fire(0, 110, 2.6));
  if (tick % 90 === 30) events.push(...loopEvents(state.enemies.slice(0, 40), 170));
  return events;
}

/** 게임과 같은 방식으로 창에 맞춰 띄운다. */
export function showCrowd(width: number, height: number, stage: StageId) {
  const canvas = document.createElement('canvas');
  const renderer = createRenderer(canvas);
  const state = crowdState(stage);
  const scale = Math.min(width / 1280, height / 720);
  renderer.resize(scale);
  canvas.style.width = `${1280 * scale}px`;
  canvas.style.height = `${720 * scale}px`;
  document.body.replaceChildren(canvas);
  let tick = 0;
  const frame = () => {
    tick += 1;
    renderer.consume(busyEvents(state, tick), state, SETTINGS);
    renderer.advance(1 / 60);
    renderer.draw(state, 1, SETTINGS);
  };
  return { canvas, renderer, state, frame };
}

interface Timing {
  mean: number;
  median: number;
  p95: number;
  max: number;
}

function summarize(times: number[]): Timing {
  const sorted = [...times].sort((a, b) => a - b);
  const round = (value: number) => Math.round(value * 100) / 100;
  return {
    mean: round(times.reduce((sum, value) => sum + value, 0) / times.length),
    median: round(sorted[Math.floor(sorted.length / 2)]),
    p95: round(sorted[Math.floor(sorted.length * 0.95)]),
    max: round(sorted[sorted.length - 1]),
  };
}

/**
 * 프레임당 시간(ms). record는 그리기 명령을 만드는 시간,
 * flush는 1px을 읽어 래스터까지 끝낸 시간이다.
 */
export function measure(width: number, height: number, frames: number, stage: StageId) {
  const scene = showCrowd(width, height, stage);
  // 게임 캔버스는 건드리지 않고, 1px을 다른 캔버스로 옮겨 읽어 래스터를 끝낸다.
  const probe = document.createElement('canvas');
  const pen = probe.getContext('2d', { willReadFrequently: true })!;
  const run = (flush: boolean) => {
    const times: number[] = [];
    for (let index = 0; index < frames; index += 1) {
      const start = performance.now();
      scene.frame();
      if (flush) {
        pen.drawImage(scene.canvas, 0, 0, 1, 1);
        pen.getImageData(0, 0, 1, 1);
      }
      times.push(performance.now() - start);
    }
    return summarize(times);
  };
  run(false);
  return {
    enemies: scene.state.enemies.length,
    shots: scene.state.shots.length,
    record: run(false),
    flush: run(true),
  };
}
