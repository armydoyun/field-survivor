import type { WeaponDef, WeaponId } from '../types.ts';
import { pencil } from './pencil.ts';
import { ruler } from './ruler.ts';

/** 새 무기: 파일을 만들고 여기에 한 줄, data/weapons.ts에 수치 한 묶음을 더한다. */
export const WEAPON_DEFS: readonly WeaponDef[] = [pencil, ruler];

export function weaponDef(id: WeaponId): WeaponDef {
  const def = WEAPON_DEFS.find((weapon) => weapon.id === id);
  if (!def) throw new Error(`무기 동작이 없다: ${id}`);
  return def;
}
