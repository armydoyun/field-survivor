/** 손가락 기기인지 알아보고, 게임을 만지는 동안 브라우저가 끼어드는 것(밀기 · 확대 · 길게 누르기)을 막는다. 길게 눌러 뜨는 메뉴는 context-menu.ts가 막는다. */

/** 주로 손가락으로 쓰는 기기인가. 터치 화면이 달린 노트북은 아니다. */
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** 그리는 해상도의 상한. 휴대폰의 3배 화면은 2배로도 충분하고, 태블릿은 1920×1080까지만 그린다. */
const MAX_DENSITY = 2;
const MAX_SCALE = 1.5;

/** 논리 1px을 몇 픽셀로 그릴까. scale은 논리 1px의 화면 크기(CSS px)다. */
export function touchPixels(scale: number, density: number): number {
  return Math.min(scale * Math.min(density, MAX_DENSITY), MAX_SCALE);
}

/** 나머지는 ui/touch.css의 touch-action · user-select가 막는다. */
export function guardGestures(page: HTMLElement): void {
  page.classList.add('touch');
  // gesturestart는 Safari의 두 손가락 확대다.
  for (const type of ['gesturestart', 'dragstart']) {
    page.addEventListener(type, (event) => event.preventDefault());
  }
}
