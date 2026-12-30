import type { EnemyDef, FoeId } from '../types.ts';
import { bug } from './bug.ts';
import { clip } from './clip.ts';
import { dust } from './dust.ts';

/** 새 적: 파일을 만들고 여기에 한 줄, data/enemies.ts에 수치 한 줄을 더한다. */
export const ENEMY_DEFS: readonly EnemyDef[] = [dust, bug, clip];

export function enemyDef(id: FoeId): EnemyDef {
  const def = ENEMY_DEFS.find((enemy) => enemy.id === id);
  if (!def) throw new Error(`적 동작이 없다: ${id}`);
  return def;
}
