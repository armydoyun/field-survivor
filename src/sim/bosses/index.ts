/** 보스 목록. */
import type { EnemyDef } from '../types.ts';
import { crumple } from './crumple.ts';
import { metronome } from './metronome.ts';
import { redpen } from './redpen.ts';
import { shredder } from './shredder.ts';
import { spill } from './spill.ts';

/** 새 보스: 파일을 만들고 여기에 한 줄, data/bosses.ts에 수치 한 줄을 더한다. */
export const BOSS_DEFS: readonly EnemyDef[] = [crumple, spill, shredder, metronome, redpen];
