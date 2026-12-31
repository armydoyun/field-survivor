import { BOSSES } from '../data/bosses.ts';
import { enemyData } from '../data/enemies.ts';
import { CROWD, SCALING } from '../data/rules.ts';
import { distance } from './geometry.ts';
import { visitNear } from './grid.ts';
import type { Grid } from './grid.ts';
import { nextRandom } from './rng.ts';
import type {
  DamageSource,
  Enemy,
  FoeId,
  GameState,
  Hazard,
  HazardSpec,
  HitOptions,
  Shot,
  ShotSpec,
  SimContext,
  Zone,
  ZoneSpec,
} from './types.ts';

const SECONDS_PER_MINUTE = 60;

function takeId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

/** 정해진 거리를 밀어내는 처음 속도. 속도는 CROWD.pushDecay로 줄어든다. */
function pushAway(enemy: Enemy, from: { x: number; y: number }, reach: number): void {
  const gap = distance(enemy, from) || 1;
  const speed = reach * CROWD.pushDecay;
  enemy.push = { x: ((enemy.x - from.x) / gap) * speed, y: ((enemy.y - from.y) / gap) * speed };
}

export function damageEnemy(
  state: GameState,
  enemy: Enemy,
  amount: number,
  source: DamageSource,
  options: HitOptions = {},
): void {
  if (enemy.hp <= 0) return;
  // 남은 체력보다 큰 피해는 통계에 넣지 않는다. 무기끼리 비교할 때 과장되기 때문이다.
  const dealt = Math.min(amount, enemy.hp);
  state.stats.damage[source] = (state.stats.damage[source] ?? 0) + dealt;
  enemy.hp -= amount;
  if (enemy.hp <= 0) enemy.killer = source;
  // 보스는 멈칫하지 않는다. 연사 무기로 묶어 둘 수 있으면 패턴이 사라진다.
  if (options.stun && enemy.rank !== 'boss') enemy.stun = Math.max(enemy.stun, options.stun);
  if (options.push && !enemy.heavy) pushAway(enemy, options.from ?? state.player, options.push);
  state.events.push({ type: 'hit', target: enemy.id, source, x: enemy.x, y: enemy.y, amount });
}

/** 이 시각에 태어나는 일반 적의 체력 배율. 올가미 피해도 같은 배율로 커진다. */
export function hpScale(time: number): number {
  const minutes = time / SECONDS_PER_MINUTE;
  return 1 + SCALING.hpLinear * minutes + SCALING.hpQuadratic * minutes ** 2;
}

function damageScale(time: number): number {
  return 1 + (SCALING.damageLinear * time) / SECONDS_PER_MINUTE;
}

export function spawnEnemy(state: GameState, type: FoeId, x: number, y: number): Enemy {
  const boss = BOSSES.find((data) => data.id === type);
  const data = boss ?? enemyData(type);
  // 보스의 체력과 피해는 표의 값 그대로다.
  const hp = data.hp * (boss ? 1 : hpScale(state.time));
  const enemy: Enemy = {
    id: takeId(state),
    type,
    rank: boss ? 'boss' : 'normal',
    x,
    y,
    px: x,
    py: y,
    radius: data.radius,
    hp,
    maxHp: hp,
    speed: data.speed,
    damage: data.damage * (boss ? 1 : damageScale(state.time)),
    xp: data.xp,
    heavy: data.heavy ?? false,
    angle: Math.atan2(state.player.y - y, state.player.x - x),
    phase: 'move',
    timer: 0,
    age: 0,
    push: { x: 0, y: 0 },
    stun: 0,
    marked: 0,
    warning: null,
    wrap: boss ? { open: false, cooldown: 0, held: 0, heldTotal: 0 } : null,
    killer: null,
    memory: {},
  };
  state.enemies.push(enemy);
  return enemy;
}

function shoot(state: GameState, spec: ShotSpec): Shot {
  const { angle, speed, ...rest } = spec;
  const shot: Shot = {
    pierce: 0,
    bounce: 0,
    stun: 0,
    push: 0,
    ...rest,
    id: takeId(state),
    px: spec.x,
    py: spec.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    hitIds: [],
    memory: {},
  };
  state.shots.push(shot);
  return shot;
}

function addZone(state: GameState, spec: ZoneSpec): Zone {
  const zone: Zone = {
    ...spec,
    id: takeId(state),
    px: spec.x,
    py: spec.y,
    lifeTotal: spec.life,
    timer: 0,
    memory: {},
  };
  state.zones.push(zone);
  return zone;
}

/** 바닥의 예고(웅덩이 · 칼날 띠)가 시작되거나 실제로 아프기 시작했다. */
export function announceHazard(state: GameState, hazard: Hazard, phase: 'warn' | 'act'): void {
  if (!hazard.attack) return;
  state.events.push({
    type: 'attack',
    phase,
    attack: hazard.attack,
    foe: hazard.owner,
    target: hazard.id,
    x: hazard.x,
    y: hazard.y,
    angle: hazard.shape.type === 'band' ? hazard.shape.angle : 0,
    duration: phase === 'warn' ? hazard.warnTotal : hazard.life,
  });
}

export function addHazard(state: GameState, spec: HazardSpec): Hazard {
  const warn = spec.warn ?? 0;
  const hazard: Hazard = {
    vx: 0,
    vy: 0,
    isBullet: false,
    ...spec,
    id: takeId(state),
    px: spec.x,
    py: spec.y,
    warn,
    warnTotal: warn,
  };
  state.hazards.push(hazard);
  if (warn > 0) announceHazard(state, hazard, 'warn');
  return hazard;
}

export function createContext(state: GameState, grid: Grid): SimContext {
  const near: SimContext['near'] = (x, y, radius) => {
    const found: Enemy[] = [];
    visitNear(grid, x, y, radius, (enemy) => found.push(enemy));
    return found;
  };
  return {
    state,
    near,
    random: () => nextRandom(state),
    emit: (event) => state.events.push(event),
    nearest(x, y, radius, count) {
      const gap = (enemy: Enemy) => (enemy.x - x) ** 2 + (enemy.y - y) ** 2;
      return near(x, y, radius)
        .sort((a, b) => gap(a) - gap(b) || a.id - b.id)
        .slice(0, count);
    },
    damage: (enemy, amount, source, options) => damageEnemy(state, enemy, amount, source, options),
    shoot: (spec) => shoot(state, spec),
    addZone: (spec) => addZone(state, spec),
    addHazard: (spec) => addHazard(state, spec),
    spawn: (type, x, y) => spawnEnemy(state, type, x, y),
  };
}
