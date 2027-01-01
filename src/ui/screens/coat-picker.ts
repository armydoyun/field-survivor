/** 캐릭터 선택 화면의 덧칠 줄. 아직 안 열린 단계도 흐리게 보인다. */
import { TIERS } from '../../data/tiers.ts';
import { h } from '../dom.ts';
import { optionRow } from '../options.ts';
import type { CharacterRow, UiActions } from '../view.ts';

/** 키보드의 한 줄이기도 하다: 좌우로 단계를 바꾸고 Enter로 시작한다. */
export function coatPicker({ data, tier, maxTier }: CharacterRow, actions: UiActions): HTMLElement {
  if (maxTier === 0) return h('p', { class: 'coat-none' }, '덧칠: 이기면 열립니다');
  const tiers = TIERS.map((_, index) => {
    const number = index + 1;
    return { face: String(number), name: `덧칠 ${number}`, locked: number > maxTier };
  });
  const options = [{ face: '없음', name: '덧칠 없음' }, ...tiers];
  const line = h(
    'button',
    { class: 'coat-line' },
    h('small', {}, '덧칠'),
    optionRow(options, tier, (picked) => actions.setTier(data.id, picked)),
  );
  line.dataset.tierOf = data.id;
  line.dataset.starts = data.id;
  return line;
}
