/** 점검 장면의 입구. tools/look.mjs가 묶어서 브라우저에 띄운다. 게임 배포본에는 들어가지 않는다. */
import type { StageId, WeaponId } from '../../src/sim/types.ts';
import { measure, showCrowd } from './crowd.ts';
import { attackSheet, echoSheet, inkSheet, markSheet } from './effect-sheets.ts';
import { iconSheet } from './icons.ts';
import { bossSheet, foeSheet, loopSheet, weaponSheet } from './sheets.ts';
import { metronomeSheet, staffSheet } from './staff-sheets.ts';
import { measureSounds } from './sound.ts';

const FIRST: WeaponId[] = ['pencil', 'ruler', 'compass', 'tack'];
const SECOND: WeaponId[] = ['band', 'stapler', 'marker', 'plane'];

const SHEETS = {
  foes: foeSheet,
  bosses: bossSheet,
  staff: staffSheet,
  metronome: metronomeSheet,
  weapons1: () => weaponSheet(FIRST),
  weapons2: () => weaponSheet(SECOND),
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
