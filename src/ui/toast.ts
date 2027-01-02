/** 게임을 멈추지 않는 알림(도장 상자 · 새 도장 · 곧 올 것). */
import { enemyData } from '../data/enemies.ts';
import { FOREWARN } from '../data/events.ts';
import { stampData } from '../data/stamps.ts';
import type { Choice, EnemyId, GameEvent, GameState } from '../sim/types.ts';
import { cardText, isFinal } from './cards.ts';
import { h } from './dom.ts';

/** 알림이 남아 있는 시간. 판의 시계를 쓰므로 일시정지하면 함께 멈춘다. */
const TOAST_SECONDS = 4;
/** 곧 올 것의 알림은 온 뒤 이만큼 더 남는다. */
const WARN_LINGER = 0.5;

function gainText(choice: Choice): string {
  if (choice.kind === 'heal') return `체력 +${choice.amount}`;
  if (choice.kind === 'gold') return `골드 +${choice.amount}`;
  const { title } = cardText(choice);
  return isFinal(choice) || choice.kind === 'evolve'
    ? `${title} 완성`
    : `${title} Lv${choice.level}`;
}

/** 곧 올 것의 글. 보스는 밑그림이 대신 말한다. */
function warningText(event: Extract<GameEvent, { type: 'forewarn' }>): string | null {
  if (event.kind === 'ring') return '곧 사방 포위!';
  if (event.kind === 'march') return '줄지어 온다!';
  if (event.kind === 'swarm') return `${enemyData(event.foe as EnemyId).name} 떼가 온다!`;
  return null;
}

/** 알림 한 장에 담을 글. 알릴 것이 없으면 null */
function toastFor(event: GameEvent): HTMLElement | null {
  if (event.type === 'forewarn') {
    const text = warningText(event);
    return text ? h('div', { class: 'toast forewarn' }, h('b', {}, text)) : null;
  }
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

/** 게임을 멈추지 않는 알림. 여러 개면 아래로 쌓인다. 곧 올 것은 위 가운데에 뜬다. */
export function createToast() {
  const root = h('div', { class: 'toasts' });
  const warnings = h('div', { class: 'warnings' });
  let shown: { element: HTMLElement; until: number; warn: boolean }[] = [];
  let owner: Readonly<GameState> | null = null;
  function refill(): void {
    for (const [box, warn] of [
      [root, false],
      [warnings, true],
    ] as const) {
      box.replaceChildren(
        ...shown.filter((item) => item.warn === warn).map((item) => item.element),
      );
    }
  }
  return {
    roots: [root, warnings],
    notify(events: readonly GameEvent[], state: Readonly<GameState>): void {
      for (const event of events) {
        const element = toastFor(event);
        if (!element) continue;
        if (owner !== state) shown = [];
        owner = state;
        const warn = event.type === 'forewarn';
        const life = warn ? FOREWARN.lead + WARN_LINGER : TOAST_SECONDS;
        shown.push({ element, warn, until: state.time + life });
        refill();
      }
    },
    update(state: Readonly<GameState>): void {
      root.hidden = owner !== state;
      warnings.hidden = owner !== state;
      const left = shown.filter((item) => state.time < item.until);
      if (left.length === shown.length) return;
      shown = left;
      refill();
    },
  };
}
