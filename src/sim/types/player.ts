/** 계약: 플레이어 · 잉크 선 · 덧그릴 고리 · 남은 물감. */
import type { Body, Point } from './body.ts';

export interface Player extends Body {
  hp: number;
  maxHp: number;
  /** 마지막으로 움직인 방향(단위 벡터). 멈춰도 남는다. */
  facing: Point;
  moving: boolean;
  /** 남은 피격 무적 시간 */
  invulnerable: number;
  /** 빨라져 있는 남은 시간(개구쟁이의 '잽싸게') */
  haste: number;
  level: number;
  xp: number;
  /** 다음 레벨까지 필요한 양 */
  xpNeed: number;
  rerolls: number;
}

/** 잉크 선. points는 오래된 것부터이고 마지막 점이 머리(플레이어 자리)다. */
export interface Trail {
  points: Point[];
  length: number;
  maxLength: number;
  /** 다시 판정하기까지 남은 시간. 0보다 크면 선을 흐리게 그린다. */
  cooldown: number;
  /** 고리를 닫아 얻은 무적이 남은 시간. 화면이 막을 그린다(다친 뒤의 무적과 가른다). */
  guard: number;
}

/** 닫은 고리 모양으로 남은 물감(화가의 '덧칠') */
export interface PaintPool {
  points: Point[];
  /** 마르기까지 남은 시간 */
  left: number;
}

/** 닫힌 고리가 한 번 더 그어지기를 기다린다(도구 '덧그리기'). */
export interface Echo {
  points: Point[];
  /** 그어지기까지 남은 시간. 처음 값은 LOOP.echoDelay */
  timer: number;
}
