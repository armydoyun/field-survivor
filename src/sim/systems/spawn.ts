/** 웨이브 표대로 일반 적을 내보낸다. */
import { SPAWN, TICK, VIEW } from '../../data/rules.ts';
import type { EnemyId, StageId, WaveData, WaveEntry } from '../../data/schema.ts';
import { tierRules } from '../../data/tiers.ts';
import { enemyData } from '../../data/enemies.ts';
import { stageData } from '../../data/stages/index.ts';
import { enemyDef } from '../enemies/index.ts';
import { spawnEnemy } from '../entities.ts';
import { nextRandom } from '../rng.ts';
import type { Enemy, GameState, Point, SimContext } from '../types.ts';

export function currentWave(time: number, stage: StageId = 'grid'): WaveData {
  const { waves } = stageData(stage);
  return waves.findLast((wave) => wave.from <= time) ?? waves[0];
}

/** 화면 바로 밖의 네모 테두리에서 고른 자리. 뭉치는 반경만큼 더 밖에 두어 통째로 가려지게 한다. */
export function edgePoint(ctx: SimContext, extra: number): Point {
  const { player } = ctx.state;
  const halfWidth = VIEW.width / 2 + SPAWN.margin + extra;
  const halfHeight = VIEW.height / 2 + SPAWN.margin + extra;
  const along = ctx.random() * 2 - 1;
  const side = ctx.random() < 1 / 2 ? -1 : 1;
  // 긴 변에 그만큼 더 자주 나와야 사방이 고르다.
  if (ctx.random() < halfWidth / (halfWidth + halfHeight)) {
    return { x: player.x + along * halfWidth, y: player.y + side * halfHeight };
  }
  return { x: player.x + side * halfWidth, y: player.y + along * halfHeight };
}

/** 한 번에 함께 나오는 마리 수 */
function groupSize({ id, pack }: WaveEntry): number {
  return pack?.size ?? enemyData(id).group ?? 1;
}

/** 이 적이 동시에 있을 수 있는 수를 채웠는가 */
export function isFull(state: GameState, id: EnemyId): boolean {
  const { limit } = enemyData(id);
  return limit !== undefined && state.enemies.filter(({ type }) => type === id).length >= limit;
}

/** 줄 · 짝으로 나오는 적은 그 모양으로, 아니면 하나. 첫째가 앞장선다. */
export function spawnGroup(state: GameState, id: EnemyId, at: Point, count: number): Enemy[] {
  const { gather } = enemyDef(id);
  if (gather) return gather(state, at, count);
  return count > 0 ? [spawnEnemy(state, id, at.x, at.y)] : [];
}

/**
 * 다음에 나올 무리. 뭉치는 한 번에 여럿이 나오므로 그만큼 덜 뽑아야
 * 마리 수의 비율이 weight와 맞는다.
 */
function pickEntry(ctx: SimContext, wave: WaveData): WaveEntry {
  const chance = (entry: WaveEntry) => entry.weight / groupSize(entry);
  const enemies = wave.enemies.filter(({ id }) => !isFull(ctx.state, id));
  const total = enemies.reduce((sum, entry) => sum + chance(entry), 0);
  let roll = ctx.random() * total;
  for (const entry of enemies) {
    roll -= chance(entry);
    if (roll < 0) return entry;
  }
  return enemies[0];
}

/** 원 안에 고르게 흩은 자리 */
export function packSpots(state: GameState, center: Point, count: number, radius: number): Point[] {
  return Array.from({ length: count }, () => {
    const angle = nextRandom(state) * Math.PI * 2;
    const reach = Math.sqrt(nextRandom(state)) * radius;
    return { x: center.x + Math.cos(angle) * reach, y: center.y + Math.sin(angle) * reach };
  });
}

/** 원 안에 고르게 흩어 놓는다. */
export function spawnPack(
  state: GameState,
  type: EnemyId,
  center: Point,
  count: number,
  radius: number,
): void {
  for (const { x, y } of packSpots(state, center, count, radius)) spawnEnemy(state, type, x, y);
}

/** 판을 시작할 때 한 번. 어느 쪽에 있을지는 시드가 정한다. */
export function spawnOpening(state: GameState): void {
  const { enemy, distance, pack } = stageData(state.config.stage).opening;
  const angle = nextRandom(state) * Math.PI * 2;
  const center = {
    x: state.player.x + Math.cos(angle) * distance,
    y: state.player.y + Math.sin(angle) * distance,
  };
  spawnPack(state, enemy, center, pack.size, pack.radius);
}

/**
 * 멀리 뒤처진 적은 플레이어 건너편의 화면 밖으로 다시 들어온다. 도망만으로 떼어 낼 수 없다.
 * 무작위가 아니라 맞은편으로 옮기므로 함께 뒤처진 뭉치는 다시 모여서 나타난다.
 */
function recall(ctx: SimContext, enemy: Enemy): void {
  const { player } = ctx.state;
  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  const [halfWidth, halfHeight] = [VIEW.width / 2, VIEW.height / 2];
  const beyond = Math.max(Math.abs(dx) - halfWidth, Math.abs(dy) - halfHeight);
  if (enemy.rank === 'boss' || beyond < SPAWN.leash) return;
  const scale = Math.min(
    (halfWidth + SPAWN.margin) / Math.abs(dx),
    (halfHeight + SPAWN.margin) / Math.abs(dy),
  );
  const from = { x: enemy.x, y: enemy.y };
  enemy.x = player.x - dx * scale;
  enemy.y = player.y - dy * scale;
  enemy.phase = 'move';
  enemy.warning = null;
  enemyDef(enemy.type).recalled?.(ctx.state, enemy, from);
}

/** 뭉치는 등장량을 미리 당겨 쓴다. 빚을 갚을 때까지 다음 무리가 나오지 않아 평균은 같다. */
export function spawnWave(ctx: SimContext): void {
  const { state } = ctx;
  for (const enemy of state.enemies) recall(ctx, enemy);
  const wave = currentWave(state.time, state.config.stage);
  const halved = !wave.fixedRate && state.enemies.some((enemy) => enemy.rank === 'boss');
  const rate = wave.rate * (1 + tierRules(state.config.tier).spawnRate);
  state.director.debt += rate * (halved ? SPAWN.bossRate : 1) * TICK;
  while (state.director.debt >= 1) {
    const entry = pickEntry(ctx, wave);
    const { id, pack } = entry;
    const size = groupSize(entry);
    state.director.debt -= size;
    const count = Math.min(size, Math.max(0, wave.cap - state.enemies.length));
    const at = edgePoint(ctx, pack?.radius ?? 0);
    if (enemyDef(id).gather) spawnGroup(state, id, at, count);
    else spawnPack(state, id, at, count, pack?.radius ?? 0);
  }
}
