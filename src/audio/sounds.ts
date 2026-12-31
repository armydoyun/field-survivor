/** 모든 소리의 목록. 소리 하나하나의 모양은 *-sounds.ts에 있다. */
import { loop, swish } from './loop-sounds.ts';
import { MOMENT_SOUNDS } from './moment-sounds.ts';
import { WEAPON_SOUNDS } from './weapon-sounds.ts';

export type { Sound } from './sound-shape.ts';

export const SOUNDS = { loop, swish, ...WEAPON_SOUNDS, ...MOMENT_SOUNDS };

export type SoundName = keyof typeof SOUNDS;
