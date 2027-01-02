/** 도감의 무기 · 도구 갈피와 올가미 한 장. 글과 수치는 카드 · 가진 것의 설명과 같은 것을 쓴다. */
import { CHARACTERS } from '../../data/characters.ts';
import { LASSO, LASSO_MAX, LOOP_FORMS, LOOP_FORM_IDS } from '../../data/lasso.ts';
import { PASSIVES } from '../../data/passives.ts';
import { LOOP } from '../../data/rules.ts';
import type { WeaponData } from '../../data/schema.ts';
import { WEAPONS } from '../../data/weapons.ts';
import { lassoRank } from '../../sim/index.ts';
import { cardText, lassoChange, passiveChange } from '../cards.ts';
import { h } from '../dom.ts';
import { LOOP_TEXT } from '../owned-info.ts';
import type { Art } from '../view.ts';
import { branch, facts, head, listRow } from './book-parts.ts';
import type { BookItem } from './book-parts.ts';

const THUMB = 36;
const BIG = 84;
const BRANCH = 60;

function branches(data: WeaponData, art: Art): HTMLElement[] {
  if (!data.evolutions) return [];
  const boxes = (['A', 'B'] as const).map((id) => {
    const { title, text, change } = cardText({ kind: 'evolve', id: data.id, branch: id });
    const icon = art.icon({ kind: 'evolve', id: data.id, branch: id }, BRANCH);
    return branch(icon, title, [text, change]);
  });
  const top = data.levels.length;
  return [
    h('p', { class: 'dim small' }, `Lv${top}에서 둘 중 하나로 완성합니다`),
    h('div', { class: 'book-branches' }, ...boxes),
  ];
}

function weaponPage(data: WeaponData, art: Art): HTMLElement[] {
  const { id, name, text, levels } = data;
  const owners = CHARACTERS.filter(({ weapon }) => weapon === id).map((item) => item.name);
  const rows = levels.map((_, index): [string, string] => {
    const level = index + 1;
    return [`Lv${level}`, cardText({ kind: 'weapon', id, level }).change];
  });
  const icon = art.icon({ kind: 'weapon', id, level: 1 }, BIG);
  const aside = owners.length > 0 ? `시작 캐릭터: ${owners.join(' · ')}` : '';
  return [head(icon, name, [text], aside), facts(rows), ...branches(data, art)];
}

export function weaponItems(art: Art, open: (index: number) => void): BookItem[] {
  return WEAPONS.map((data, index) => {
    const icon = art.icon({ kind: 'weapon', id: data.id, level: 1 }, THUMB);
    return {
      card: listRow(icon, data.name, () => open(index)),
      page: () => weaponPage(data, art),
    };
  });
}

export function passiveItems(art: Art, open: (index: number) => void): BookItem[] {
  return PASSIVES.map(({ id, name, text, maxLevel }, index) => {
    const icon = (size: number) => art.icon({ kind: 'passive', id, level: 1 }, size);
    return {
      card: listRow(icon(THUMB), name, () => open(index)),
      page() {
        const rows = Array.from({ length: maxLevel }, (_, step): [string, string] => [
          `Lv${step + 1}`,
          passiveChange(id, step + 1),
        ]);
        return [head(icon(BIG), name, [text]), facts(rows)];
      },
    };
  });
}

export function loopItem(art: Art, onClick: () => void): BookItem {
  const icon = (size: number) => art.icon({ kind: 'lasso', level: 1, form: '' }, size);
  return {
    card: listRow(icon(THUMB), '올가미', onClick),
    page() {
      const first = [
        `피해 ${LOOP.damage} + 레벨마다 ${LOOP.damagePerLevel}`,
        `선 ${LOOP.length}`,
        `조이는 거리 ${lassoRank(1).pull}px`,
        `재사용 ${LOOP.cooldown}초`,
      ].join(' · ');
      const rows: [string, string][] = [['Lv1', first]];
      for (let level = 2; level <= LASSO.levels.length; level += 1) {
        rows.push([`Lv${level}`, lassoChange(level)]);
      }
      const forms = LOOP_FORM_IDS.map((form) => {
        const { name, text } = LOOP_FORMS[form];
        const picture = art.icon({ kind: 'lasso', level: LASSO_MAX, form }, BRANCH);
        return branch(picture, name, [text]);
      });
      return [
        head(icon(BIG), '올가미', [LOOP_TEXT]),
        facts(rows),
        h('p', { class: 'dim small' }, `Lv${LASSO_MAX}에서 둘 중 하나로 완성합니다`),
        h('div', { class: 'book-branches' }, ...forms),
      ];
    },
  };
}
