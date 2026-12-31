/** 계약: 발사체 · 적의 위험 · 내 범위. */
import type { FoeAttack, FoeId, WeaponId } from '../../data/schema.ts';
import type { Body, Point } from './body.ts';

/** 내 발사체 */
export interface Shot extends Body {
  readonly id: number;
  weapon: WeaponId;
  /** 그림을 고르는 이름(ARCHITECTURE.md 7절). 없으면 무기의 기본 모습 */
  kind?: string;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  bounce: number;
  life: number;
  stun: number;
  push: number;
  /** 이미 맞힌 적 */
  hitIds: number[];
  memory: Record<string, number>;
}

/** 원, 또는 (x, y)에서 angle 쪽으로 뻗은 띠 */
export type Shape =
  | { type: 'circle'; radius: number }
  | { type: 'band'; angle: number; length: number; width: number };

/** (x, y)에서 angle을 가운데로 펼친 부채꼴. half는 반각 */
export interface Fan {
  type: 'fan';
  angle: number;
  half: number;
  radius: number;
}

/** 적 탄 · 예고 범위 · 웅덩이 · 칼날 띠 · 부채. 언제나 빨간색으로 그린다. */
export interface Hazard extends Point {
  readonly id: number;
  /** 만든 쪽. 그림을 고를 때 쓴다. */
  owner: FoeId;
  /** 이것을 만든 공격. 'puddle'은 감싸서 닦을 수 있다. */
  attack?: FoeAttack;
  px: number;
  py: number;
  vx: number;
  vy: number;
  shape: Shape | Fan;
  damage: number;
  /** 남은 예고 시간. 0이 되기 전에는 아프지 않다. */
  warn: number;
  /** 처음 예고 시간. 진행률을 그릴 때 쓴다. */
  warnTotal: number;
  /** 예고가 끝난 뒤 남은 시간 */
  life: number;
  /** 올가미로 지울 수 있고, 맞히면 사라진다(탄). */
  isBullet: boolean;
}

/** 내 지속 범위: 압정, 형광펜 띠, 폭발 */
export interface Zone extends Point {
  readonly id: number;
  weapon: WeaponId;
  /** needle · tack · stripe · blast (ARCHITECTURE.md 7절) */
  kind?: string;
  /** 직전 틱의 자리. 컴퍼스 바늘처럼 움직이는 범위를 부드럽게 그릴 때 쓴다. */
  px: number;
  py: number;
  shape: Shape;
  damage: number;
  /** 남은 시간과 처음 시간 */
  life: number;
  lifeTotal: number;
  /** 다음 피해까지 */
  timer: number;
  memory: Record<string, number>;
}
