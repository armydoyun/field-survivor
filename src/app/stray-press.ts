/** 판 도중에 저절로 뜬 화면을 이동하던 손이 잘못 누르지 않게, 뜬 직후의 마우스 · 터치를 무시한다. 키보드는 그대로다. */
import type { ScreenName } from '../ui/view.ts';

/** 화면이 뜬 뒤 무시하는 시간(ms) */
export const STRAY = 350;
const SUDDEN: readonly ScreenName[] = ['choice', 'result'];

/** 돌려주는 함수를 화면이 바뀔 때마다 부른다. */
export function ignoreStrayPresses(
  target: EventTarget,
  now: () => number,
): (name: ScreenName) => void {
  let shownAt = -Infinity;
  let pressedAt = -Infinity;
  // 뜬 직후에 누르기 시작했으면 늦게 떼어도 잘못 누른 것이다.
  target.addEventListener('pointerdown', () => void (pressedAt = now()), { capture: true });
  target.addEventListener(
    'click',
    (event) => {
      // Enter로 누른 클릭은 detail이 0이다. 둘째 손가락의 클릭(second-tap.ts)은 isTrusted가 아니다.
      const byKey = event.isTrusted && (event as MouseEvent).detail === 0;
      if (byKey || pressedAt - shownAt >= STRAY) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true },
  );
  return (name) => {
    shownAt = SUDDEN.includes(name) ? now() : -Infinity;
  };
}
