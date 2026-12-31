/** 게임을 멈추지 않는 알림(도장 상자). */
import type { Choice, GameEvent, GameState } from '../sim/types.ts';
import { cardText } from './cards.ts';
import { h } from './dom.ts';

/** 도장 상자 알림이 남아 있는 시간. 판의 시계를 쓰므로 일시정지하면 함께 멈춘다. */
const TOAST_SECONDS = 4;

function gainText(choice: Choice): string {
  if (choice.kind === 'heal') return `체력 +${choice.amount}`;
  if (choice.kind === 'gold') return `골드 +${choice.amount}`;
  const { title } = cardText(choice);
  return choice.kind === 'evolve' ? `${title} 완성` : `${title} Lv${choice.level}`;
}

/** 게임을 멈추지 않는 알림 */
export function createToast() {
  const root = h('div', { class: 'toast' });
  let until = 0;
  let owner: Readonly<GameState> | null = null;
  return {
    root,
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      for (const event of events) {
        if (event.type !== 'chest') continue;
        const gains = event.gains.map((choice) => h('b', {}, gainText(choice)));
        root.replaceChildren(h('span', {}, '도장 상자'), ...gains);
        owner = state;
        until = state.time + TOAST_SECONDS;
      }
    },
    update(state: Readonly<GameState>): void {
      root.hidden = owner !== state || state.time >= until;
    },
  };
}
