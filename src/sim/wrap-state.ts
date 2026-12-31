/** 보스의 감싸기 상태(열림 · 제한 시간 · 멈춤)를 바꾸고 읽는다. 판정은 systems/wrap.ts */
import { TICK } from '../data/rules.ts';
import type { Enemy } from './types.ts';

export function isHeld(enemy: Enemy): boolean {
  return (enemy.wrap?.held ?? 0) > 0;
}

/** 보스 파일이 매 틱 부른다. 지금이 통하는 순간이어도 제한 시간이나 멈춰 있는 동안에는 닫혀 있다. */
export function openWrap(enemy: Enemy, when: boolean): void {
  const { wrap } = enemy;
  if (wrap) wrap.open = when && wrap.cooldown <= 0 && wrap.held <= 0;
}

/** 시간을 한 틱 보낸다. 이 틱에 멈춰 있으면 true */
export function tickWrap(enemy: Enemy): boolean {
  const { wrap } = enemy;
  if (!wrap) return false;
  wrap.cooldown = Math.max(0, wrap.cooldown - TICK);
  if (wrap.held <= 0) return false;
  wrap.held = Math.max(0, wrap.held - TICK);
  wrap.open = false;
  return true;
}
