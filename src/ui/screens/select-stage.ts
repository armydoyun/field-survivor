/** 캐릭터 선택 화면의 지면 줄. */
import { bossData } from '../../data/bosses.ts';
import { h } from '../dom.ts';
import { optionRow } from '../options.ts';
import type { ScreenData, UiActions } from '../view.ts';

/** 지면 고르기. 아직 안 열린 지면은 흐리고, 여는 조건을 적는다. */
export function stageLine({ stages }: ScreenData, actions: UiActions): HTMLButtonElement {
  const chosen = stages.findIndex((row) => row.chosen);
  const next = stages.find((row) => !row.unlocked);
  const boss = bossData(stages[chosen].data.finalBoss).name;
  const condition = next?.data.needs && `${next.data.name}: ${next.data.needs.text}`;
  const options = stages.map(({ data: { name }, unlocked }) => ({
    face: name,
    name,
    locked: !unlocked,
  }));
  const line = h(
    'button',
    { class: 'line stage', onClick: () => actions.pickStage(0) },
    h('strong', {}, '지면'),
    h('span', { class: 'dim' }, condition ?? `마지막 상대는 ${boss}`),
    optionRow(options, chosen, (index) => actions.setStage(stages[index].data.id)),
  );
  line.dataset.stages = 'true';
  return line;
}
