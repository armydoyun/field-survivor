/** 왼쪽 위의 가진 것: 무기 한 줄, 도구 한 줄. 그림과 레벨 점만 보인다. */
import { passiveData } from '../data/passives.ts';
import { weaponData } from '../data/weapons.ts';
import type { Choice, GameState } from '../sim/types.ts';
import { h } from './dom.ts';
import type { MakeIcon } from './view.ts';

const ICON_SIZE = 30;

export interface Owned {
  /** 그림을 부르는 선택지 */
  icon: Choice;
  level: number;
  maxLevel: number;
}

export function ownedWeapons(state: Readonly<GameState>): Owned[] {
  return state.weapons.map(({ id, level, evolution }) => ({
    icon: evolution ? { kind: 'evolve', id, branch: evolution } : { kind: 'weapon', id, level },
    level,
    maxLevel: weaponData(id).levels.length,
  }));
}

export function ownedPassives(state: Readonly<GameState>): Owned[] {
  return state.passives.map(({ id, level }) => ({
    icon: { kind: 'passive', id, level },
    level,
    maxLevel: passiveData(id).maxLevel,
  }));
}

function ownedItem({ icon, level, maxLevel }: Owned, makeIcon: MakeIcon): HTMLElement {
  const dots = Array.from({ length: maxLevel }, (_, index) =>
    h('i', { class: index < level ? 'on' : '' }),
  );
  return h(
    'div',
    { class: `owned ${icon.kind}` },
    makeIcon(icon, ICON_SIZE),
    h('div', { class: 'dots' }, ...dots),
  );
}

export function createLoadout(makeIcon: MakeIcon) {
  const weapons = h('div', { class: 'owned-row' });
  const passives = h('div', { class: 'owned-row' });
  let shown = '';
  return {
    rows: [weapons, passives],
    /** 매 프레임 불러도 가진 것이 바뀌었을 때만 다시 만든다. 만들었으면 true */
    update(state: Readonly<GameState>): boolean {
      const key = [
        ...state.weapons.map(({ id, level, evolution }) => `${id}${level}${evolution ?? ''}`),
        ...state.passives.map(({ id, level }) => `${id}${level}`),
      ].join();
      if (key === shown) return false;
      shown = key;
      weapons.replaceChildren(...ownedWeapons(state).map((item) => ownedItem(item, makeIcon)));
      passives.replaceChildren(...ownedPassives(state).map((item) => ownedItem(item, makeIcon)));
      return true;
    },
  };
}
