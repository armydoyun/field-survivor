/** 점검 장면의 재료. ARCHITECTURE.md 7절의 약속대로 상태를 손으로 채운다. */
import { BOSSES } from '../../src/data/bosses.ts';
import { LOOP } from '../../src/data/rules.ts';
import { createRun } from '../../src/sim/index.ts';
import type {
  Branch,
  Enemy,
  FoeId,
  GameEvent,
  GameState,
  Hazard,
  Pickup,
  PickupKind,
  Point,
  Shape,
  Shot,
  WeaponId,
  Zone,
} from '../../src/sim/types.ts';

let nextId = 1000;

const RADIUS: Record<string, number> = {
  dust: 11,
  bug: 9,
  blot: 14,
  clip: 14,
  pin: 12,
  smudge: 22,
};

export function emptyState(): GameState {
  const state = createRun({ seed: 1, characterId: 'clerk', meta: {} });
  state.enemies = [];
  state.weapons = [];
  state.pickups = [];
  return state;
}

export function foe(id: string, x: number, y: number, extra: Partial<Enemy> = {}): Enemy {
  const boss = BOSSES.find((item) => item.id === id);
  nextId += 1;
  return {
    id: nextId,
    type: id as FoeId,
    rank: boss ? 'boss' : 'normal',
    x,
    y,
    px: x,
    py: y,
    radius: boss?.radius ?? RADIUS[id] ?? 14,
    hp: 60,
    maxHp: 100,
    speed: 50,
    damage: 8,
    xp: 1,
    heavy: false,
    angle: Math.atan2(-y, -x),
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
    ...extra,
  };
}

export function elite(id: string, x: number, y: number): Enemy {
  return foe(id, x, y, { rank: 'elite', radius: (RADIUS[id] ?? 14) * 1.6 });
}

export function weapon(state: GameState, id: WeaponId, evolution: Branch | null): void {
  state.weapons.push({ id, level: 5, evolution, cooldown: 0, memory: {} });
}

export function shot(
  id: WeaponId,
  x: number,
  y: number,
  angle: number,
  radius: number,
  speed = 400,
): Shot {
  nextId += 1;
  return {
    id: nextId,
    weapon: id,
    x,
    y,
    px: x,
    py: y,
    radius,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    damage: 10,
    pierce: 0,
    bounce: 0,
    life: 1,
    stun: 0,
    push: 0,
    hitIds: [],
    memory: {},
  };
}

export function zone(
  id: WeaponId,
  kind: string,
  x: number,
  y: number,
  shape: Shape,
  life = 1,
  lifeTotal = 2,
): Zone {
  nextId += 1;
  return {
    id: nextId,
    weapon: id,
    kind,
    x,
    y,
    px: x,
    py: y,
    shape,
    damage: 5,
    life,
    lifeTotal,
    timer: 0,
    memory: {},
  };
}

export function hazard(
  owner: string,
  x: number,
  y: number,
  shape: Shape,
  extra: Partial<Hazard> = {},
): Hazard {
  nextId += 1;
  return {
    id: nextId,
    owner: owner as FoeId,
    x,
    y,
    px: x,
    py: y,
    vx: 60,
    vy: 30,
    shape,
    damage: 10,
    warn: 0,
    warnTotal: 1,
    life: 2,
    isBullet: false,
    ...extra,
  };
}

export function pickup(kind: PickupKind, x: number, y: number): Pickup {
  nextId += 1;
  return {
    id: nextId,
    kind,
    x,
    y,
    px: x,
    py: y,
    radius: kind === 'xp' ? 6 : 10,
    value: 1,
    pull: 0,
    absorbed: false,
  };
}

export function fire(angle: number, radius: number, arc: number): GameEvent {
  return { type: 'fire', weapon: 'ruler', x: 0, y: 0, angle, radius, arc };
}

/** 손으로 돈 고리. 게임의 선처럼 점이 촘촘하고 천천히 찌그러진다. */
export function ringPoints(x: number, y: number, radius: number): Point[] {
  const count = Math.round((radius * 5.6) / LOOP.spacing);
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const reach = radius * (1 + Math.sin(angle * 3 + 1) * 0.05);
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach * 0.8 };
  });
}

/** 적 몇이 들어 있는 고리를 닫는 이벤트 묶음 */
export function loopEvents(enemies: readonly Enemy[], radius: number): GameEvent[] {
  const points = ringPoints(0, 0, radius);
  const kills: GameEvent[] = enemies.map((item) => ({
    type: 'kill',
    target: item.id,
    source: 'loop',
    enemy: item.type,
    rank: item.rank,
    x: item.x,
    y: item.y,
    radius: item.radius,
    angle: item.angle,
  }));
  const loop: GameEvent = {
    type: 'loop',
    points,
    kills: kills.length,
    hits: 0,
    absorbed: kills.length,
    erased: 0,
  };
  return [...kills, loop];
}

/** radius 안에 고르게 흩은 자리. 같은 순번은 같은 자리다. */
export function spread(index: number, inner: number, outer: number): { x: number; y: number } {
  const angle = index * 2.399963;
  const reach = Math.sqrt(((index * 0.754878) % 1) * (outer ** 2 - inner ** 2) + inner ** 2);
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach };
}
