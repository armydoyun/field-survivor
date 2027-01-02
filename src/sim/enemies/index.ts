/** 적 목록. 보스도 여기서 함께 찾는다. */
import { BOSS_DEFS } from '../bosses/index.ts';
import type { EnemyDef, FoeId } from '../types.ts';
import { bang } from './bang.ts';
import { blot } from './blot.ts';
import { bug } from './bug.ts';
import { clip } from './clip.ts';
import { cursive } from './cursive.ts';
import { dust } from './dust.ts';
import { ellipsis } from './ellipsis.ts';
import { note } from './note.ts';
import { pair } from './pair.ts';
import { paren } from './paren.ts';
import { pin } from './pin.ts';
import { rest } from './rest.ts';
import { smudge } from './smudge.ts';
import { staccato } from './staccato.ts';

/** 새 적: 파일을 만들고 여기에 한 줄, data/enemies.ts에 수치 한 줄을 더한다. */
export const ENEMY_DEFS: readonly EnemyDef[] = [
  ...[dust, bug, blot, clip, pin, smudge],
  ...[note, pair, rest, staccato],
  ...[paren, bang, ellipsis, cursive],
];

const DEFS: ReadonlyMap<string, EnemyDef> = new Map(
  [...ENEMY_DEFS, ...BOSS_DEFS].map((def) => [def.id, def]),
);

export function enemyDef(id: FoeId): EnemyDef {
  const def = DEFS.get(id);
  if (!def) throw new Error(`적 동작이 없다: ${id}`);
  return def;
}
