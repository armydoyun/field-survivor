/** 점검이 쓰는 무기 목록. 손으로 적지 않고 data/weapons.ts에서 읽는다. */
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/data/weapons.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  charset: 'utf8',
});
const url = `data:text/javascript;charset=utf-8,${encodeURIComponent(outputFiles[0].text)}`;
const { WEAPONS } = await import(url);

export const WEAPON_IDS = WEAPONS.map(({ id }) => id);

/** 칸을 꽉 채운 넷씩. 마지막 묶음이 모자라면 앞에서부터 채운다. */
export const WEAPON_GROUPS = Array.from({ length: Math.ceil(WEAPON_IDS.length / 4) }, (_, group) =>
  Array.from({ length: 4 }, (_, slot) => WEAPON_IDS[(group * 4 + slot) % WEAPON_IDS.length]),
);
