/**
 * id와 데이터 표의 모양의 입구. 로직은 없다. 정의는 schema/ 폴더에 있다.
 *
 * data는 sim을 import하지 않으므로 둘이 함께 쓰는 이름은 여기에 둔다.
 * sim/types.ts가 다시 내보내니 render · ui · audio는 sim/types.ts만 보면 된다.
 */
export type * from './schema/foes.ts';
export type * from './schema/growth.ts';
export type * from './schema/ids.ts';
export type * from './schema/stages.ts';
export type * from './schema/stamps.ts';
export type * from './schema/tiers.ts';
export type * from './schema/waves.ts';
export type * from './schema/weapons.ts';
