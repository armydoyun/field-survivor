/** 적과 보스의 상태. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다. */
import type { FoeId } from '../../data/schema.ts';
import type { Body, DamageSource, Point } from '../types.ts';

export type Rank = 'normal' | 'elite' | 'boss';

export interface Enemy extends Body {
  readonly id: number;
  type: FoeId;
  rank: Rank;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xp: number;
  /** 밀리지 않는다. */
  heavy: boolean;
  /** 바라보거나 돌진하는 방향 */
  angle: number;
  phase: EnemyPhase;
  /** 특별한 자세. suck: 파쇄기가 빨아들이는 중 */
  pose?: 'suck';
  /** 쌍음표의 짝의 id. 짝이 이미 지워졌을 수 있다. */
  mate?: number;
  /** 스타카토가 내릴 자리. 정해 두었거나 뛰는 중에만 있다. */
  landing?: Point;
  /** 지금 phase의 남은 시간 */
  timer: number;
  /** 태어난 뒤 지난 시간 */
  age: number;
  push: Point;
  /** 무기에 끌려 미끄러지는 중. 아니면 null */
  pull: Pull | null;
  /** 펜이 그리기 시작하고 지난 시간. 보스가 나타난 직후에만 있다(sim/entrance.ts). */
  entrance?: number;
  /** 남은 멈칫 시간. 그동안 움직이지 않는다. */
  stun: number;
  /** 남은 '표시' 시간(형광펜 완성형 B) */
  marked: number;
  /** 몸에 붙은 돌진 예고. 언제나 빨간색으로 그린다. */
  warning: Warning | null;
  /** 감싸기의 상태. 보스에게만 있다. */
  wrap: WrapState | null;
  /** 이 적을 지운 공격. 살아 있으면 null */
  killer: DamageSource | null;
  /** 행동 파일이 자유롭게 쓰는 기억 */
  memory: Record<string, number>;
}

/** (x, y)까지 speed(px/s)로 미끄러진다. left는 남은 시간 */
export interface Pull extends Point {
  speed: number;
  left: number;
}

/** 멈칫(stun)과 다르다. 보스는 멈칫에 면역이지만 감싸기에는 걸린다. */
export interface WrapState {
  /** 지금 감싸면 통한다. 화면은 파란 점선 테두리를 띄운다. 제한 시간이나 멈춰 있는 동안에는 false */
  open: boolean;
  /** 다시 통하기까지 남은 시간 */
  cooldown: number;
  /** 남은 기절 · 멈춤 시간. 0보다 크면 움직이지도 공격하지도 않고 피해를 더 받는다. */
  held: number;
  /** 처음 기절 · 멈춤 시간. 남은 만큼을 그릴 때 쓴다. */
  heldTotal: number;
}

/** move 다가감 · windup 예고 · act 돌진 등 실행 · rest 숨 고르기 */
export type EnemyPhase = 'move' | 'windup' | 'act' | 'rest';

export interface Warning {
  angle: number;
  length: number;
  width: number;
  /** 0에서 시작해 1이 되면 실행한다. */
  progress: number;
}
