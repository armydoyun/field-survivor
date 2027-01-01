/** 점검 장면의 입구. tools/look.mjs가 묶어서 브라우저에 띄운다. 게임 배포본에는 들어가지 않는다. */
import { WEAPONS } from '../../src/data/weapons.ts';
import type { StageId } from '../../src/sim/types.ts';
import { measure, showCrowd } from './crowd.ts';
import { attackSheet, echoSheet, inkSheet, markSheet } from './effect-sheets.ts';
import { iconSheet } from './icons.ts';
import { bossSheet, foeSheet, loopSheet, weaponSheet } from './sheets.ts';
import { metronomeSheet, staffSheet } from './staff-sheets.ts';
import { measureSounds } from './sound.ts';

/** 무기 넷씩 한 장: weapons1, weapons2 … */
const WEAPON_SHEETS = Object.fromEntries(
  Array.from({ length: Math.ceil(WEAPONS.length / 4) }, (_, page) => {
    const ids = WEAPONS.slice(page * 4, page * 4 + 4).map(({ id }) => id);
    return [`weapons${page + 1}`, () => weaponSheet(ids)];
  }),
);

const SHEETS = {
  foes: foeSheet,
  bosses: bossSheet,
  staff: staffSheet,
  metronome: metronomeSheet,
  ...WEAPON_SHEETS,
  loop: loopSheet,
  marks: markSheet,
  attacks: attackSheet,
  echo: echoSheet,
  inks: inkSheet,
  icons: iconSheet,
};

const look = {
  names: Object.keys(SHEETS),
  show(name: keyof typeof SHEETS): void {
    document.body.replaceChildren(SHEETS[name]());
  },
  crowd(width: number, height: number, stage: StageId): void {
    const scene = showCrowd(width, height, stage);
    for (let index = 0; index < 40; index += 1) scene.frame();
  },
  measure,
  measureSounds,
};

export type Look = typeof look;
Object.assign(window, { look });
