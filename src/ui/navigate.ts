/** 메뉴의 방향키: 초점을 옮기고, 좌우로 값을 바꾸는 줄에서는 값을 바꾸고, 카드 줄에서는 카드를 고른다. */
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

/** 한 줄에 나란히 놓인 버튼들(data-row, 캐릭터 카드)이면 그 줄 */
const rowOf = (button: HTMLButtonElement) => button.closest('[data-row]');

/** 카드 줄의 좌우: 옆 카드를 고른다. 끝에서는 그대로라 막힌 소리가 난다. */
function turnCard(
  list: HTMLButtonElement[],
  index: number,
  turn: -1 | 1,
  actions: UiActions,
): boolean {
  const current = list[index];
  const row = current && rowOf(current);
  if (!row || !current.dataset.character) return false;
  const beside = list[index + turn];
  const next = beside && rowOf(beside) === row ? beside : current;
  next.focus();
  actions.pickCharacter(next.dataset.character as CharacterId);
  return true;
}

/** 위아래는 카드 줄을 통째로 지나고, 그 줄에 들어갈 때는 고른 카드로 간다. */
function beyond(list: HTMLButtonElement[], index: number, step: -1 | 1): HTMLButtonElement {
  const at = (place: number) => (place + list.length) % list.length;
  const from = list[index] && rowOf(list[index]);
  let next = index < 0 ? 0 : at(index + step);
  while (from && next !== index && rowOf(list[next]) === from) next = at(next + step);
  const into = list[next] && rowOf(list[next]);
  return into?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? list[next];
}

/** Enter: 초점이 있는 것이 판을 시작하는 자리(data-starts)면 시작하고 true */
export function startFocused(actions: UiActions): boolean {
  const { starts } = (document.activeElement as HTMLElement | null)?.dataset ?? {};
  if (!starts) return false;
  actions.start(starts as CharacterId);
  return true;
}

/** 초점을 옮겼으면 true */
/** 격자(data-grid="열 수")의 위아래는 한 줄씩. 격자를 벗어나면 null */
function down(list: HTMLButtonElement[], index: number, step: -1 | 1): HTMLButtonElement | null {
  const grid = list[index]?.closest<HTMLElement>('[data-grid]');
  if (!grid) return null;
  const next = list[index + step * Number(grid.dataset.grid)];
  if (next && grid.contains(next)) return next;
  // 맨 윗줄 · 아랫줄에서는 격자의 앞 · 뒤로 나간다.
  const inside = list.filter((item) => grid.contains(item));
  const edge = list.indexOf(inside[step < 0 ? 0 : inside.length - 1]);
  return beyond(list, edge, step);
}

/** 카드 줄이 아닌 한 줄(도감의 갈피)의 좌우: 옆 버튼. 끝에서는 그대로 */
function along(list: HTMLButtonElement[], index: number, turn: -1 | 1): HTMLButtonElement | null {
  const current = list[index];
  const row = current && rowOf(current);
  if (!row) return null;
  const beside = list[index + turn];
  return beside && rowOf(beside) === row ? beside : current;
}

export function moveFocus(screen: HTMLElement, direction: Direction, actions: UiActions): boolean {
  const list = buttons(screen);
  const index = list.indexOf(document.activeElement as HTMLButtonElement);
  const sideways = direction === 'left' || direction === 'right';
  const turn = direction === 'left' ? -1 : 1;
  if (sideways && turnValue(list[index], turn, actions)) return false;
  // 카드를 고른 소리가 나므로 옮긴 소리는 내지 않는다.
  if (sideways && turnCard(list, index, turn, actions)) return false;
  const step = direction === 'up' || direction === 'left' ? -1 : 1;
  // 일시정지 화면 아래의 버튼에서 위로 가면 목록의 끝이 아니라 고른 것으로 간다.
  const out = direction === 'up' && list[index] && !list[index].matches('.pick');
  const chosen = out ? screen.querySelector<HTMLButtonElement>('.pick[aria-current]') : null;
  if (chosen) {
    chosen.focus();
    return true;
  }
  const next =
    (sideways ? along(list, index, turn) : down(list, index, step)) ?? beyond(list, index, step);
  next?.focus();
  return next !== undefined && next !== list[index];
}
