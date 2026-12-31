/**
 * 무기와 적을 만드는 계약. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다.
 * 전투를 만드는 쪽(2A)만 알면 되는 것이라 파일을 나눴다.
 */
import type { FoeId, WeaponId, WeaponStats, WrapId } from '../../data/schema.ts';
import type {
  DamageSource,
  Enemy,
  GameEvent,
  GameState,
  Hazard,
  Point,
  Shot,
  WeaponSlot,
  Zone,
} from '../types.ts';

export interface HitOptions {
  /** 밀어내는 거리. from에서 멀어지는 쪽으로 민다. */
  push?: number;
  from?: Point;
  stun?: number;
}

export type ShotSpec = Pick<Shot, 'weapon' | 'x' | 'y' | 'radius' | 'damage' | 'life'> & {
  angle: number;
  speed: number;
} & Partial<Pick<Shot, 'kind' | 'pierce' | 'bounce' | 'stun' | 'push'>>;

export type ZoneSpec = Pick<Zone, 'weapon' | 'x' | 'y' | 'shape' | 'damage' | 'life'> &
  Partial<Pick<Zone, 'kind'>>;

export type HazardSpec = Pick<Hazard, 'owner' | 'x' | 'y' | 'shape' | 'damage' | 'life'> &
  Partial<Pick<Hazard, 'vx' | 'vy' | 'warn' | 'isBullet' | 'attack'>>;

/** 무기와 적이 쓰는 좁은 도구. 틱마다 새로 만든다. */
export interface SimContext {
  readonly state: GameState;
  /** 0 이상 1 미만 */
  random(): number;
  emit(event: GameEvent): void;
  /** 원에 몸이 닿는 살아 있는 적 */
  near(x: number, y: number, radius: number): Enemy[];
  /** 가까운 순서로 최대 count마리 */
  nearest(x: number, y: number, radius: number, count: number): Enemy[];
  damage(enemy: Enemy, amount: number, source: DamageSource, options?: HitOptions): void;
  shoot(spec: ShotSpec): Shot;
  addZone(spec: ZoneSpec): Zone;
  addHazard(spec: HazardSpec): Hazard;
  spawn(type: FoeId, x: number, y: number): Enemy;
}

/** 무기 하나 = 파일 하나. sim/weapons/index.ts의 목록에 한 줄 더하면 등록된다. */
export interface WeaponDef {
  id: WeaponId;
  /** 매 틱. slot.cooldown은 이미 줄어 있고, 발동했으면 무기가 다시 채운다. */
  update(ctx: SimContext, slot: WeaponSlot, stats: Readonly<WeaponStats>): void;
  /** 발사체가 움직이기 직전(유도 등) */
  steer?(ctx: SimContext, shot: Shot): void;
  /** 발사체가 적을 맞힌 직후(튕김, 폭발 등). 피해는 이미 들어갔다. */
  onHit?(ctx: SimContext, shot: Shot, enemy: Enemy): void;
  /** 내 범위가 살아 있는 동안 매 틱 */
  updateZone?(ctx: SimContext, zone: Zone): void;
}

/** 적 하나 = 파일 하나. sim/enemies/index.ts의 목록에 한 줄 더하면 등록된다. */
export interface EnemyDef {
  id: FoeId;
  /** 매 틱. 멈칫한 동안에는 불리지 않는다. */
  update(ctx: SimContext, enemy: Enemy): void;
  /** 지워진 뒤 목록에서 빠질 때(분열 등) */
  onDeath?(ctx: SimContext, enemy: Enemy): void;
  /** 몸을 감싸면 멈추는 보스만. 언제 통하는지는 update가 wrap.open으로 정한다. */
  wrap?: BossWrap;
}

/** 감쌌을 때 일어나는 것. 닦기는 보스가 아니라 웅덩이의 것이라 여기 없다. */
export interface BossWrap {
  id: Exclude<WrapId, 'wipe'>;
  /** 멈추기 전에 하던 공격을 끊는다. */
  interrupt?(enemy: Enemy): void;
}
