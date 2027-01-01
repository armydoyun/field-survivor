/** 모든 소리의 목록. 소리 하나하나의 모양은 *-sounds.ts에 있다. */
import { FOE_SOUNDS } from './foe-sounds.ts';
import { CHALLENGE_SOUNDS } from './challenge-sounds.ts';
import { ITEM_SOUNDS } from './item-sounds.ts';
import { cut, echo, erase, loop, swish } from './loop-sounds.ts';
import { MOMENT_SOUNDS } from './moment-sounds.ts';
import { WEAPON_SOUNDS } from './weapon-sounds.ts';
import { WRAP_SOUNDS } from './wrap-sounds.ts';

export type { Sound } from './sound-shape.ts';

export const SOUNDS = {
  loop,
  swish,
  echo,
  erase,
  cut,
  ...WRAP_SOUNDS,
  ...FOE_SOUNDS,
  ...WEAPON_SOUNDS,
  ...MOMENT_SOUNDS,
  ...ITEM_SOUNDS,
  ...CHALLENGE_SOUNDS,
};

export type SoundName = keyof typeof SOUNDS;
