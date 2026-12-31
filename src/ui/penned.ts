/** 화면의 테 · 칠 · 초점 · 표시를 펜 그림으로 입힌다. 무엇에 어떤 모양을 입히는지는 여기서만 정한다. */
import { h } from './dom.ts';
import type { DrawPen, PenShape } from './view.ts';

/** 위에서부터 먼저 맞는 것 하나. 색은 CSS의 --pen이 정한다(penned.css). */
const SHAPES: readonly [string, PenShape][] = [
  ['.line.off, .line.locked, .stamp-card:not(.stamped)', 'faint'],
  ['.card.evolve', 'bold'],
  ['.seal.empty, .stamp-card:not(.stamped) .mark', 'blank'],
  ['.seal, .mark, .stamp-toast', 'stamp'],
  ['.gauge', 'gauge'],
  ['.gauge-fill', 'hatch'],
  ['.owned.evolve', 'frame'],
  ['.owned, .card .key', 'faint'],
  ['.primary', 'filled'],
  ['.plain, .card, .line, .facts, .stamp-card, .toast, .coach, .coach-line', 'frame'],
  ['.ring', 'ring'],
  ['.option:not(.locked) .ink-dot, .ink-goal i', 'dot'],
  ['.bar i', 'bar'],
];

/**
 * 그림의 크기는 브라우저가 자리를 다 잡은 뒤에 재고, 크기가 바뀔 때마다 다시 그린다.
 * 글꼴이 늦게 오거나 글이 바뀌어도 언제나 요소에 맞는다. 첫 그림도 화면에 보이기 전에 끝난다.
 */
export function createPenned(draw: DrawPen) {
  const pens = new WeakMap<Element, (size: ResizeObserverSize) => void>();
  const observer = new ResizeObserver((entries) => {
    for (const { target, borderBoxSize } of entries) {
      if (target.isConnected) pens.get(target)?.(borderBoxSize[0]);
      else observer.unobserve(target);
    }
  });

  function dress(element: HTMLElement, shape: PenShape, seed: number): void {
    let [width, height] = [0, 0];
    const layer = (kind: PenShape) => {
      const canvas = h('canvas', { class: kind === 'focus' ? 'pen pen-focus' : 'pen' });
      canvas.setAttribute('aria-hidden', 'true');
      element.append(canvas);
      return canvas;
    };
    const base = layer(shape);
    let focus: HTMLCanvasElement | null = null;
    const paint = () => {
      if (width === 0) return;
      const color = (name: string) => getComputedStyle(element).getPropertyValue(name).trim();
      draw(base, { shape, width, height, seed, color: color('--pen') });
      if (focus) draw(focus, { shape: 'focus', width, height, seed, color: color('--mine') });
    };
    element.classList.add('penned');
    // 숨으면 크기가 0이 된다. 같은 크기로 돌아오면 그린 것을 그대로 쓴다.
    pens.set(element, ({ inlineSize, blockSize }) => {
      if (inlineSize === 0 || (inlineSize === width && blockSize === height)) return;
      [width, height] = [inlineSize, blockSize];
      paint();
    });
    observer.observe(element);
    if (element.tagName !== 'BUTTON') return;
    element.addEventListener('focus', () => {
      if (focus) return;
      focus = layer('focus');
      paint();
    });
  }

  /** root 안에서 아직 입히지 않은 것을 모두 입힌다. */
  return function pen(root: HTMLElement): void {
    let seed = 0;
    for (const [selector, shape] of SHAPES) {
      for (const element of root.querySelectorAll<HTMLElement>(selector)) {
        seed += 1;
        if (!element.classList.contains('penned')) dress(element, shape, seed);
      }
    }
  };
}
