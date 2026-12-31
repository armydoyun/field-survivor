/** 길이로 값을 보이는 띠(경험치 · 보스 체력). */
import { h } from './dom.ts';

/** 속은 가득 찬 그림 한 장이고 값만큼만 보이게 자른다. 줄어도 다시 그리지 않아 빗금이 제자리에 있다. */
export function createGauge(kind = '') {
  const fill = h('div', { class: `gauge-fill ${kind && `${kind}-fill`}`.trim() });
  const root = h('div', { class: `gauge ${kind}`.trim() }, fill);
  let shown = '';
  return {
    root,
    /** 0 ~ 1. 넘치면 끝에서 멈춘다. */
    set(ratio: number): void {
      const hidden = (100 * (1 - Math.min(1, Math.max(0, ratio)))).toFixed(2);
      if (hidden === shown) return;
      shown = hidden;
      fill.style.clipPath = `inset(0 ${hidden}% 0 0)`;
    },
  };
}
