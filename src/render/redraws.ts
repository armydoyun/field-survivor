/** 화면 배율이 바뀌면 다시 그려야 하는 캔버스들. 버려진 화면의 것은 저절로 빠진다. */

export function createRedraws<Spec>(
  paint: (canvas: HTMLCanvasElement, spec: Spec, scale: number) => void,
) {
  /** 논리 1px이 실제 화면의 몇 픽셀인지 */
  let scale = 1;
  let known: WeakRef<HTMLCanvasElement>[] = [];
  const specs = new WeakMap<HTMLCanvasElement, Spec>();
  return {
    resize(next: number): void {
      scale = next;
      for (const item of known) {
        const canvas = item.deref();
        const spec = canvas && specs.get(canvas);
        if (canvas && spec) paint(canvas, spec, scale);
      }
    },
    /** 그리고, 다음에 배율이 바뀌면 같은 것을 다시 그린다. */
    draw(canvas: HTMLCanvasElement, spec: Spec): void {
      paint(canvas, spec, scale);
      if (!specs.has(canvas)) {
        known = known.filter((item) => item.deref());
        known.push(new WeakRef(canvas));
      }
      specs.set(canvas, spec);
    },
  };
}
