/** 적 · 발사체 · 범위 · 위험을 만들어 상태에 넣는다. 떨어지는 것은 drops.ts */
import { BOSSES } from '../data/bosses.ts';
import { enemyData } from '../data/enemies.ts';
import { tierRules } from '../data/tiers.ts';
import { damageScale, hpScale } from './scaling.ts';
import type {
  Enemy,
  FoeId,
  GameState,
  Hazard,
  HazardSpec,
  Shot,
  ShotSpec,
  Zone,
  ZoneSpec,
} from './types.ts';

function takeId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

export function spawnEnemy(state: GameState, type: FoeId, x: number, y: number): Enemy {
  const boss = BOSSES.find((data) => data.id === type);
  const data = boss ?? enemyData(type);
  // 보스의 체력과 피해는 표의 값 그대로다. 시간 배율도 덧칠의 체력도 붙지 않는다.
  const hp =
    data.hp * (boss ? 1 : hpScale(state.time) * (1 + tierRules(state.config.tier).enemyHp));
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
    pull: null,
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

export function shoot(state: GameState, spec: ShotSpec): Shot {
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

export function addZone(state: GameState, spec: ZoneSpec): Zone {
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
    angle: hazard.shape.type === 'circle' ? 0 : hazard.shape.angle,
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
