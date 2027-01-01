/** 메뉴의 방향키: 초점을 옮기고, 좌우로 값을 바꾸는 줄에서는 값을 바꾼다. */
import type { CharacterId } from '../data/schema.ts';
import type { SettingKey, UiActions } from './view.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

export function buttons(screen: HTMLElement): HTMLButtonElement[] {
  return [...screen.querySelectorAll<HTMLButtonElement>('button:not([data-off])')];
}

/** 좌우로 값을 바꾸는 줄(설정 · 지면 · 캐릭터의 덧칠)이면 바꾸고 true */
function turnValue(line: HTMLButtonElement | undefined, turn: -1 | 1, actions: UiActions): boolean {
  const { adjust, stages, tierOf } = line?.dataset ?? {};
  if (adjust) actions.adjust(adjust as SettingKey, turn);
  else if (stages) actions.pickStage(turn);
  else if (tierOf) actions.pickTier(tierOf as CharacterId, turn);
  else return false;
  return true;
}

/** 초점을 옮겼으면 true */
export function moveFocus(screen: HTMLElement, direction: Direction, actions: UiActions): boolean {
  const list = buttons(screen);
  const index = list.indexOf(document.activeElement as HTMLButtonElement);
  const sideways = direction === 'left' || direction === 'right';
  const turn = direction === 'left' ? -1 : 1;
  if (sideways && turnValue(list[index], turn, actions)) return false;
  const step = direction === 'up' || direction === 'left' ? -1 : 1;
  // 일시정지 화면 아래의 버튼에서 위로 가면 목록의 끝이 아니라 고른 것으로 간다.
  const out = direction === 'up' && list[index] && !list[index].matches('.pick');
  const chosen = out ? screen.querySelector<HTMLButtonElement>('.pick[aria-current]') : null;
  if (chosen) {
    chosen.focus();
    return true;
  }
  const next = index < 0 ? 0 : (index + step + list.length) % list.length;
  list[next]?.focus();
  return next !== index && list[next] !== undefined;
}
