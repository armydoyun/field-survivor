/** 캐릭터 선택의 카드 한 장: 초상 · 이름 · 이긴 기록(잠겼으면 여는 조건). 누르면 고르기만 한다. */
import { bossData } from '../../data/bosses.ts';
import { h } from '../dom.ts';
import type { Art, CharacterRow, UiActions } from '../view.ts';

/** 초상의 크기(논리 px): 마우스 · 손가락 */
const PORTRAIT = { mouse: 96, touch: 124 };

/** 이긴 가장 높은 단계. 아직 못 이겼으면 빈 글, 도장으로 연 캐릭터는 '새 캐릭터' */
function record({ cleared, data: { unlock } }: CharacterRow): string {
  if (cleared === null) return unlock && 'stamp' in unlock ? '새 캐릭터' : '';
  return cleared === 0 ? '승리' : `덧칠 ${cleared}`;
}

/** 여는 조건의 짧은 글 */
function lockNote({ data: { unlock } }: CharacterRow): string {
  if (!unlock) return '';
  return 'boss' in unlock ? `${bossData(unlock.boss).name} 처치` : unlock.note;
}

export function characterCard(
  row: CharacterRow,
  actions: UiActions,
  portrait: Art['portrait'],
  touch: boolean,
): HTMLButtonElement {
  const { data, unlocked, chosen } = row;
  const card = h(
    'button',
    {
      class: unlocked ? 'character-card' : 'character-card locked',
      onClick: () => actions.pickCharacter(data.id),
    },
    portrait(data.id, touch ? PORTRAIT.touch : PORTRAIT.mouse),
    h('strong', {}, data.name),
    h('small', {}, unlocked ? record(row) : lockNote(row)),
  );
  card.setAttribute('aria-pressed', String(chosen));
  if (!unlocked) card.setAttribute('aria-label', `${data.name} (잠김) ${lockNote(row)}`);
  card.dataset.character = data.id;
  card.dataset.starts = data.id;
  if (chosen) card.dataset.autofocus = 'true';
  return card;
}
