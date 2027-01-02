/** 왼쪽 위의 가진 것: 무기 한 줄, 도구 한 줄, 올가미 한 줄. 그림과 레벨 점이 보이는 버튼이고, 설명은 tooltip.ts가 띄운다. */
import { LASSO_MAX, LOOP_FORMS } from '../data/lasso.ts';
import { passiveData } from '../data/passives.ts';
import { weaponData } from '../data/weapons.ts';
import type { Choice, GameState } from '../sim/types.ts';
import { isFinal } from './cards.ts';
import { h } from './dom.ts';
import { passiveKey, weaponKey } from './owned-info.ts';
import type { MakeIcon } from './view.ts';

const ICON_SIZE = 30;

export interface Owned {
  /** 설명(owned-info.ts)의 key */
  key: string;
  name: string;
  /** 그림을 부르는 선택지 */
  icon: Choice;
  level: number;
  maxLevel: number;
}

export function ownedWeapons(state: Readonly<GameState>): Owned[] {
  return state.weapons.map(({ id, level, evolution }) => {
    const data = weaponData(id);
    return {
      key: weaponKey(id),
      name: (evolution && data.evolutions?.[evolution].name) || data.name,
      icon: evolution ? { kind: 'evolve', id, branch: evolution } : { kind: 'weapon', id, level },
      level,
      maxLevel: data.levels.length,
    };
  });
}

export function ownedPassives(state: Readonly<GameState>): Owned[] {
  return state.passives.map(({ id, level }) => {
    const { name, maxLevel } = passiveData(id);
    return {
      key: passiveKey(id),
      name,
      icon: { kind: 'passive', id, level },
      level,
      maxLevel,
    };
  });
}

export function ownedLasso({ lasso }: Readonly<GameState>): Owned[] {
  const { level, form } = lasso;
  const name = form ? LOOP_FORMS[form].name : '올가미';
  const icon: Choice = { kind: 'lasso', level, form };
  return [{ key: 'loop', name, icon, level, maxLevel: LASSO_MAX }];
}

/** 아이콘에 마우스를 올리고, 벗어나고, 누른 것. finger는 손가락 · 펜으로 눌렀는가 */
export interface Peek {
  over(key: string, at: HTMLElement): void;
  out(): void;
  press(key: string, at: HTMLElement, finger: boolean): void;
}

/** 판을 걷는 손과 키보드에 끼어들지 않게 초점을 받지 않는다(Tab에도, 누른 뒤에도). */
function ownedButton({ key, icon, maxLevel }: Owned, makeIcon: MakeIcon, peek: Peek) {
  const dots = Array.from({ length: maxLevel }, () => h('i'));
  const element = h(
    'button',
    { class: `owned ${isFinal(icon) ? 'evolve' : icon.kind}` },
    makeIcon(icon, ICON_SIZE),
    h('div', { class: 'dots' }, ...dots),
  );
  element.tabIndex = -1;
  let finger = false;
  element.addEventListener('mousedown', (event) => event.preventDefault());
  element.addEventListener('pointerdown', ({ pointerType }) => {
    finger = pointerType !== 'mouse';
  });
  element.addEventListener('pointerenter', ({ pointerType, buttons }) => {
    // 누른 채 걷다가 지나가는 것은 보는 것이 아니다.
    if (pointerType === 'mouse' && buttons === 0) peek.over(key, element);
  });
  element.addEventListener('pointerleave', ({ pointerType }) => {
    if (pointerType === 'mouse') peek.out();
  });
  element.addEventListener('click', () => peek.press(key, element, finger));
  return element;
}

/** 가진 것마다 버튼 하나를 두고 다시 쓴다. 올린 마우스 아래의 버튼이 바뀌지 않는다. */
function createRow(makeIcon: MakeIcon, peek: Peek) {
  const row = h('div', { class: 'owned-row' });
  const made = new Map<string, HTMLElement>();
  return {
    row,
    /** 새 버튼이나 새 점을 만들었으면 true(펜 그림을 입혀야 한다) */
    update(items: readonly Owned[]): boolean {
      let added = false;
      const elements = items.map((item) => {
        const { icon } = item;
        const form = icon.kind === 'evolve' ? icon.branch : icon.kind === 'lasso' ? icon.form : '';
        const id = `${item.key}:${form}`;
        let element = made.get(id);
        if (!element) {
          element = ownedButton(item, makeIcon, peek);
          made.set(id, element);
          added = true;
        }
        element.setAttribute('aria-label', `${item.name} Lv${item.level}`);
        // 차고 빔이 바뀐 점은 새로 만든다. 그림은 새 것에만 한 번 입힌다.
        element.querySelectorAll('.dots i').forEach((dot, index) => {
          const on = index < item.level;
          if (dot.classList.contains('on') === on) return;
          dot.replaceWith(h('i', on ? { class: 'on' } : {}));
          added = true;
        });
        return element;
      });
      const same =
        row.children.length === elements.length &&
        elements.every((element, index) => row.children[index] === element);
      if (!same) row.replaceChildren(...elements);
      for (const [id, element] of made) if (!elements.includes(element)) made.delete(id);
      return added;
    },
  };
}

export function createLoadout(makeIcon: MakeIcon, peek: Peek) {
  const weapons = createRow(makeIcon, peek);
  const passives = createRow(makeIcon, peek);
  const lasso = createRow(makeIcon, peek);
  let shown = '';
  return {
    rows: [weapons.row, passives.row, lasso.row],
    /** 매 프레임 불러도 가진 것이 바뀌었을 때만 손댄다. 새 버튼이 생겼으면 true */
    update(state: Readonly<GameState>): boolean {
      const key = [
        ...state.weapons.map(({ id, level, evolution }) => `${id}${level}${evolution ?? ''}`),
        ...state.passives.map(({ id, level }) => `${id}${level}`),
        `lasso${state.lasso.level}${state.lasso.form}`,
      ].join();
      if (key === shown) return false;
      shown = key;
      return [
        weapons.update(ownedWeapons(state)),
        passives.update(ownedPassives(state)),
        lasso.update(ownedLasso(state)),
      ].includes(true);
    },
  };
}
