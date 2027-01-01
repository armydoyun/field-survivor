/** 캐릭터 선택 화면의 덧칠 고르기. */
import { TIERS } from '../../data/tiers.ts';
import { h } from '../dom.ts';
import { optionRow } from '../options.ts';
import type { CharacterRow, UiActions } from '../view.ts';

/** 덧칠 단계. 아직 안 열린 단계도 흐리게 보인다. */
export function coatPicker({ data, tier, maxTier }: CharacterRow, actions: UiActions): HTMLElement {
  if (maxTier === 0) return h('span', { class: 'coat none' }, '덧칠: 이기면 열립니다');
  const tiers = TIERS.map((_, index) => {
    const number = index + 1;
    return { face: String(number), name: `덧칠 ${number}`, locked: number > maxTier };
  });
  const options = [{ face: '없음', name: '덧칠 없음' }, ...tiers];
  return h(
    'span',
    { class: 'coat' },
    h('small', {}, '덧칠'),
    optionRow(options, tier, (picked) => actions.setTier(data.id, picked)),
  );
}
