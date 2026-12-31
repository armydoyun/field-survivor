/** 캐릭터 선택 화면: 위아래로 줄, 좌우로 지면(맨 윗줄)이나 덧칠 단계(캐릭터 줄)를 고른다. */
import { bossData } from '../../data/bosses.ts';
import { TIERS } from '../../data/tiers.ts';
import { weaponData } from '../../data/weapons.ts';
import { button, h } from '../dom.ts';
import { withKey } from '../key-hints.ts';
import { optionRow } from '../options.ts';
import type { CharacterRow, ScreenData, UiActions } from '../view.ts';
import { coatText } from './notes.ts';

const KEY_HELP =
  '위아래로 캐릭터, 좌우로 덧칠 단계를 고르고 Enter로 시작합니다. 맨 윗줄은 지면입니다.';
const TOUCH_HELP = '캐릭터를 누르면 시작합니다. 지면과 덧칠 단계는 먼저 눌러 고르세요.';

/** 지면 고르기. 아직 안 열린 지면은 흐리고, 여는 조건을 적는다. */
function stageLine({ stages }: ScreenData, actions: UiActions): HTMLButtonElement {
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

/** 덧칠 단계. 아직 안 열린 단계도 흐리게 보인다. */
function coatPicker({ data, tier, maxTier }: CharacterRow, actions: UiActions): HTMLElement {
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

/** 이긴 가장 높은 단계를 도장으로 찍어 보인다. */
function seal({ cleared }: CharacterRow): HTMLElement {
  if (cleared === null) return h('span', { class: 'seal empty' });
  return h('span', { class: 'seal' }, cleared === 0 ? '승리' : `덧칠 ${cleared}`);
}

function characterLine(row: CharacterRow, actions: UiActions): HTMLButtonElement {
  const { data: character, unlocked, last, tier } = row;
  const condition = character.unlockedBy
    ? `「${bossData(character.unlockedBy).name}」을(를) 처치하면 풀립니다.`
    : '';
  const about = h(
    'span',
    { class: 'about' },
    h('b', {}, `시작 무기: ${weaponData(character.weapon).name}`),
    h('span', {}, unlocked ? character.text : condition),
    ...(unlocked && tier > 0 ? [h('span', { class: 'rules' }, coatText(tier))] : []),
  );
  const line = h(
    'button',
    {
      class: unlocked ? 'line character' : 'line character locked',
      onClick: () => actions.start(character.id, tier),
    },
    h('strong', {}, unlocked ? character.name : `${character.name} (잠김)`),
    about,
    ...(unlocked ? [coatPicker(row, actions), seal(row)] : []),
  );
  line.setAttribute('aria-disabled', String(!unlocked));
  if (unlocked) line.dataset.tierOf = character.id;
  if (last) line.dataset.autofocus = 'true';
  return line;
}

export function selectScreen(data: ScreenData, actions: UiActions): HTMLElement {
  return h(
    'section',
    { class: 'screen solid' },
    h('h2', {}, '캐릭터 선택'),
    h('p', { class: 'dim' }, data.touch ? TOUCH_HELP : KEY_HELP),
    h(
      'div',
      { class: 'lines characters' },
      stageLine(data, actions),
      ...data.characters.map((row) => characterLine(row, actions)),
    ),
    button(withKey('뒤로', 'ESC', data.touch), () => actions.back()),
  );
}
