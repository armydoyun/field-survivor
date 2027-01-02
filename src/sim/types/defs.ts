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
  Mark,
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
  /**
   * 혼자 나오지 않는 적(EnemyData.group). at에 count마리까지 짓고 돌려준다. 첫째가 정예가 될 수 있다.
   * count가 모자라면 덜 짓거나 짓지 않는다.
   */
  gather?(state: GameState, at: Point, count: number): Enemy[];
  /** head에서 toward를 보고 지었을 때의 자리. 줄지어 오는 것을 미리 보일 때 쓴다. 첫 자리가 head다. */
  spots?(head: Point, toward: Point, count: number): Point[];
  /**
   * 올가미(덧그린 것 포함)가 몸에 닿으면 불린다. drawn은 버릇이 넓히기 전의 그은 고리.
   * true면 보통의 올가미 피해를 주지 않는다.
   */
  looped?(state: GameState, enemy: Enemy, drawn: readonly Point[]): boolean;
  /** 내 선에 붙어 있어, 고리를 닫는 순간(덧그리기 제외)에는 어디에 있든 고리 안처럼 맞는다. */
  clings?(enemy: Enemy): boolean;
  /** 매 틱, 멈칫했거나 '정숙'에 멈춘 동안에도. 한 번 시작하면 계속 가는 일 */
  linger?(ctx: SimContext, enemy: Enemy): void;
  /** 뒤처져 from에서 맞은편으로 옮겨진 직후 */
  recalled?(state: GameState, enemy: Enemy, from: Point): void;
  /** 매 틱. 멈칫한 동안에는 불리지 않는다. */
  update(ctx: SimContext, enemy: Enemy): void;
  /** 몸 말고도 플레이어에게 닿아 접촉 피해를 주는가 */
  touches?(state: GameState, enemy: Enemy): boolean;
  /** 경험치의 배율. dead는 같은 틱에 지워진 것 전부 */
  xpRate?(enemy: Enemy, dead: readonly Enemy[]): number;
  /** 지워진 뒤 목록에서 빠질 때(분열 등) */
  onDeath?(ctx: SimContext, enemy: Enemy): void;
  /** 몸을 감싸면 멈추는 보스만. 언제 통하는지는 update가 wrap.open으로 정한다. */
  wrap?: BossWrap;
  /** 바닥에 깔아 둔 것을 닦을 수 있는 보스만. 고리 안의 것을 지우고 돌려주면 하나마다 보스가 다친다. */
  wipe?(state: GameState, loop: readonly Point[]): Mark[];
}

/** 몸을 감쌌을 때 일어나는 것 */
export interface BossWrap {
  id: Exclude<WrapId, 'wipe'>;
  /** 멈추기 전에 하던 공격을 끊는다. */
  interrupt?(enemy: Enemy, state: GameState): void;
}
