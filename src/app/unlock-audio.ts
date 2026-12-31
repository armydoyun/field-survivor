/** 첫 입력에 소리 장치를 푼다. 손가락은 뗄 때마다 푼다. */
import type { AudioPort } from './ports.ts';

/** 브라우저는 사람이 무언가 누르기 전에는 소리를 막는다. 키와 마우스는 처음 한 번만 푼다. */
export function unlockOnce(audio: AudioPort): void {
  const controller = new AbortController();
  const unlock = (event: Event) => {
    // 손가락은 댄 순간이 아니라 뗀 순간부터 소리를 허락받는다.
    if ((event as Partial<PointerEvent>).pointerType === 'touch') return;
    controller.abort();
    audio.unlock();
  };
  for (const type of ['keydown', 'pointerdown'] as const) {
    window.addEventListener(type, unlock, { signal: controller.signal, capture: true });
  }
  // 전화를 받거나 앱을 바꾸면 휴대폰이 소리를 다시 막으므로 한 번으로 끝내지 않는다.
  window.addEventListener('touchend', () => audio.unlock(), { capture: true, passive: true });
}
