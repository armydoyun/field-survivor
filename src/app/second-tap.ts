/** 한 손가락을 댄 채 다른 손가락으로 버튼을 눌러도 눌리게 한다. 브라우저는 첫 손가락의 탭만 클릭으로 만든다. */

/** 브라우저가 같은 탭을 클릭으로도 보내면 두 번 눌리지 않게, 같은 버튼의 이 시간(ms) 안의 클릭은 버린다. */
const ECHO = 400;

export function clickSecondTaps(target: EventTarget, now: () => number): void {
  const downs = new Map<number, HTMLElement>();
  let last = { button: null as HTMLElement | null, at: -Infinity };
  const buttonAt = (event: Event) =>
    (event.target as Partial<Element> | null)?.closest?.('button') ?? null;
  const on = (type: string, react: (event: PointerEvent) => void) =>
    target.addEventListener(type, (event) => react(event as PointerEvent), { capture: true });

  on('pointerdown', (event) => {
    const button = buttonAt(event);
    if (event.pointerType === 'touch' && !event.isPrimary && button) {
      downs.set(event.pointerId, button);
    }
  });
  on('pointercancel', ({ pointerId }) => void downs.delete(pointerId));
  on('pointerup', (event) => {
    const button = downs.get(event.pointerId);
    downs.delete(event.pointerId);
    if (!button) return;
    last = { button, at: now() };
    button.click();
  });
  on('click', (event) => {
    if (!event.isTrusted || buttonAt(event) !== last.button || now() - last.at > ECHO) return;
    event.preventDefault();
    event.stopPropagation();
  });
}
