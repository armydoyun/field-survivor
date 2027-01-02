/** 도감의 캐릭터 갈피: 특성 · 요령 · 알아 둘 것 · 시작 무기 · 여는 법. */
import { CHARACTER_TEXT } from '../../data/book/characters.ts';
import { CHARACTERS } from '../../data/characters.ts';
import { weaponData } from '../../data/weapons.ts';
import type { Art } from '../view.ts';
import { facts, head, listRow } from './book-parts.ts';
import type { BookItem } from './book-parts.ts';
import { unlockText } from './character-panel.ts';

const THUMB = 44;
const BIG = 110;

export function characterItems(art: Art, open: (index: number) => void): BookItem[] {
  return CHARACTERS.map(({ id, name, text, weapon, unlock }, index) => ({
    card: listRow(art.portrait(id, THUMB), name, () => open(index)),
    page() {
      const { tip, know } = CHARACTER_TEXT[id];
      const lines = [
        `시작 무기: ${weaponData(weapon).name}`,
        unlock ? `여는 법: ${unlockText(unlock)}` : '처음부터 열려 있습니다.',
      ];
      return [
        head(art.portrait(id, BIG), name, lines),
        facts([
          ['특성', text],
          ['요령', tip],
          ['알아 둘 것', know],
        ]),
      ];
    },
  }));
}
