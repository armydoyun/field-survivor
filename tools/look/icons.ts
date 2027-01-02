/** 아이콘 모음: 카드 크기와 HUD 크기로 모두 늘어놓는다. */
import { LOOP_FORMS } from '../../src/data/lasso.ts';
import { PASSIVES } from '../../src/data/passives.ts';
import { WEAPONS } from '../../src/data/weapons.ts';
import { createIcons } from '../../src/render/icons/index.ts';
import type { Choice } from '../../src/sim/types.ts';

const CARD = 96;
const SMALL = 30;
const [WIDE, TALL, COLUMNS] = [150, 150, 9];

/** 이름과 그 아이콘을 부르는 선택지 */
function everyChoice(): [string, Choice][] {
  const list: [string, Choice][] = [];
  for (const { id, name, evolutions } of WEAPONS) {
    list.push([name, { kind: 'weapon', id, level: 1 }]);
    for (const branch of ['A', 'B'] as const) {
      list.push([evolutions?.[branch].name ?? '', { kind: 'evolve', id, branch }]);
    }
  }
  for (const { id, name } of PASSIVES) list.push([name, { kind: 'passive', id, level: 1 }]);
  list.push(['올가미', { kind: 'lasso', level: 2, form: '' }]);
  for (const form of ['swirl', 'splash'] as const) {
    list.push([LOOP_FORMS[form].name, { kind: 'lasso', level: 5, form }]);
  }
  list.push(['숨 고르기', { kind: 'heal', amount: 1 }], ['잔돈', { kind: 'gold', amount: 1 }]);
  return list;
}

export function iconSheet(): HTMLCanvasElement {
  const icons = createIcons();
  const list = everyChoice();
  const sheet = document.createElement('canvas');
  sheet.width = WIDE * COLUMNS;
  sheet.height = TALL * Math.ceil(list.length / COLUMNS);
  const pen = sheet.getContext('2d')!;
  pen.fillStyle = '#fffdf8';
  pen.fillRect(0, 0, sheet.width, sheet.height);
  pen.textAlign = 'center';
  pen.font = '13px sans-serif';
  list.forEach(([name, choice], index) => {
    const x = (index % COLUMNS) * WIDE;
    const y = Math.floor(index / COLUMNS) * TALL;
    for (const [size, left, top] of [
      [CARD, 6, 14],
      [SMALL, 110, 64],
    ]) {
      const icon = icons.make(choice, size);
      // 라인 보일의 석 장 가운데 첫 장
      pen.drawImage(icon, 0, 0, size, size, x + left, y + top, size, size);
    }
    pen.fillStyle = '#23303f';
    pen.fillText(name, x + 54, y + 130);
  });
  return sheet;
}
