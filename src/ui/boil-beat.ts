/** 화면의 라인 보일 박자: 1초에 5번 stage의 data-boil(0 · 1 · 2)을 바꾼다. 어느 장이 보이는지는 boil.css가 정한다. */

const FRAMES = 3;
const FRAME_MS = 200;

/**
 * 모두 이 값 하나를 따르므로 함께 바뀌고, 어느 순간에도 정확히 한 장만 보인다.
 * 석 장이 각자 animation을 돌면 새로 생긴 것의 박자가 어긋난다. F9로 숨긴 동안에는 멈춘다.
 */
export function startBoil(stage: HTMLElement): void {
  let frame = 0;
  stage.dataset.boil = '0';
  // 글꼴 석 벌을 미리 읽는다. 처음 바뀌는 순간이나 캔버스의 글이 예비 글꼴로 나오지 않는다.
  document.fonts?.forEach((face) => void face.load());
  window.setInterval(() => {
    if (stage.getClientRects().length === 0) return;
    frame = (frame + 1) % FRAMES;
    stage.dataset.boil = String(frame);
  }, FRAME_MS);
}
