/** 화면의 테 · 칠 · 초점 · 표시를 펜 그림으로 입힌다. 무엇에 어떤 모양을 입히는지는 여기서만 정한다. */
import { h } from './dom.ts';
import type { DrawPen, PenShape } from './view.ts';

/** 위에서부터 먼저 맞는 것 하나. 색은 CSS의 --pen이 정한다(penned.css). */
const SHAPES: readonly [string, PenShape][] = [
  ['.character-card[aria-pressed="true"], .card.evolve', 'bold'],
  [
    '.line.off, .character-card.locked, .primary[aria-disabled="true"], .stamp-card:not(.stamped)',
    'faint',
  ],
  ['.stamp-card:not(.stamped) .mark', 'blank'],
  ['.mark, .stamp-toast', 'stamp'],
  ['.title h1, h2', 'title'],
  ['.gauge', 'gauge'],
  ['.gauge-fill', 'hatch'],
  ['.owned.evolve', 'frame'],
  ['.owned, .card .key', 'faint'],
  ['.pick', 'wash'],
  ['.hud-pause i', 'bar'],
  ['.primary', 'filled'],
  [
    '.plain, .card, .line, .facts, .panel, .tip, .stamp-card, .toast, .coach, .coach-line, .note, .ready, .practice-box, .book-card, .book-page, .book-grid, .book-branch, .event-title, .character-card, .character-panel, .coat-line',
    'frame',
  ],
  ['.ring', 'ring'],
  ['.option:not(.locked) .ink-dot, .ink-goal i', 'dot'],
  ['.bar i', 'bar'],
  ['.dots i.on', 'pip-full'],
  ['.dots i', 'pip'],
  ['.option.locked .ink-dot', 'hollow'],
];

/** 손으로 그은 것은 조금씩 다른 석 장이다(ui/boil-beat.ts). 띠의 속만 길이를 읽는 것이라 멈춰 있다. */
const STILL: readonly PenShape[] = ['hatch'];
const FRAMES = 3;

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
    /** 겹쳐 놓은 그림. 흔들리는 모양은 여러 장이고 첫 장만 보인다. */
    const layers = (kind: PenShape) =>
      Array.from({ length: STILL.includes(kind) ? 1 : FRAMES }, (_, frame) => {
        const boil = STILL.includes(kind) ? '' : ` boil boil-${frame}`;
        const canvas = h('canvas', { class: `pen${kind === 'focus' ? ' pen-focus' : ''}${boil}` });
        canvas.setAttribute('aria-hidden', 'true');
        return canvas;
      });
    const base = layers(shape);
    let focus: HTMLCanvasElement[] = [];
    const text = shape === 'title' ? (element.textContent ?? '') : '';
    element.append(...base);
    const paint = (canvases: HTMLCanvasElement[], kind: PenShape, ink: string) => {
      if (width === 0) return;
      const style = getComputedStyle(element);
      const color = style.getPropertyValue(ink).trim();
      const lettering = { text, font: style.font, spacing: parseFloat(style.letterSpacing) || 0 };
      canvases.forEach((canvas, frame) =>
        draw(canvas, { width, height, seed, shape: kind, color, frame, lettering }),
      );
    };
    const paintBase = () => paint(base, shape, '--pen');
    const paintFocus = () => paint(focus, 'focus', '--mine');
    element.classList.add('penned');
    // 숨으면 크기가 0이 된다. 같은 크기로 돌아오면 그린 것을 그대로 쓴다.
    pens.set(element, ({ inlineSize, blockSize }) => {
      if (inlineSize === 0 || (inlineSize === width && blockSize === height)) return;
      [width, height] = [inlineSize, blockSize];
      paintBase();
      paintFocus();
    });
    observer.observe(element);
    if (element.tagName !== 'BUTTON') return;
    element.addEventListener('focus', () => {
      if (focus.length > 0) return;
      focus = layers('focus');
      element.append(...focus);
      // 바탕의 테는 이미 그어져 있다. 초점이 올 때마다 다시 긋지 않는다.
      paintFocus();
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
