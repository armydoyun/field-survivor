/** 게임을 멈추지 않는 알림(도장 상자 · 새 도장). */
import { stampData } from '../data/stamps.ts';
import type { Choice, GameEvent, GameState } from '../sim/types.ts';
import { cardText } from './cards.ts';
import { h } from './dom.ts';

/** 알림이 남아 있는 시간. 판의 시계를 쓰므로 일시정지하면 함께 멈춘다. */
const TOAST_SECONDS = 4;

function gainText(choice: Choice): string {
  if (choice.kind === 'heal') return `체력 +${choice.amount}`;
  if (choice.kind === 'gold') return `골드 +${choice.amount}`;
  const { title } = cardText(choice);
  return choice.kind === 'evolve' ? `${title} 완성` : `${title} Lv${choice.level}`;
}

/** 알림 한 장에 담을 글. 알릴 것이 없으면 null */
function toastFor(event: GameEvent): HTMLElement | null {
  if (event.type === 'chest') {
    const gains = event.gains.map((choice) => h('b', {}, gainText(choice)));
    return h('div', { class: 'toast' }, h('span', {}, '도장 상자'), ...gains);
  }
  if (event.type !== 'stamp') return null;
  const { name, text } = stampData(event.stamp);
  return h(
    'div',
    { class: 'toast stamp-toast' },
    h('span', {}, '새 도장'),
    h('b', {}, name),
    h('small', {}, text),
  );
}

/** 게임을 멈추지 않는 알림. 여러 개면 아래로 쌓인다. */
export function createToast() {
  const root = h('div', { class: 'toasts' });
  let shown: { element: HTMLElement; until: number }[] = [];
  let owner: Readonly<GameState> | null = null;
  return {
    root,
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      for (const event of events) {
        const element = toastFor(event);
        if (!element) continue;
        if (owner !== state) shown = [];
        owner = state;
        shown.push({ element, until: state.time + TOAST_SECONDS });
        root.replaceChildren(...shown.map((item) => item.element));
      }
    },
    update(state: Readonly<GameState>): void {
      root.hidden = owner !== state;
      const left = shown.filter((item) => state.time < item.until);
      if (left.length === shown.length) return;
      shown = left;
      root.replaceChildren(...shown.map((item) => item.element));
    },
  };
}
