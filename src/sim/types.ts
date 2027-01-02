/**
 * 계약의 입구. 상태 · 이벤트 · 무기와 적을 만드는 모양을 여기서 모두 내보낸다. 정의는 types/ 폴더에 있다.
 * 모든 폴더가 이 모양을 기준으로 맞물린다(ARCHITECTURE.md 4절). 추가만 하고, 바꾸거나 지워야 하면 보고에 적는다.
 *
 * 규칙 함수는 sim/index.ts가 내보낸다: createRun · step · choose · reroll.
 * render · ui · audio는 GameState를 읽기만 한다.
 */
export type {
  BossId,
  Branch,
  CharacterId,
  EnemyId,
  FoeAttack,
  FoeId,
  ItemId,
  LoopForm,
} from '../data/schema.ts';
export type { MetaId, Modifiers, PassiveId, StageId, StampId, WeaponId } from '../data/schema.ts';
export type { WeaponStats, WrapId } from '../data/schema.ts';
export type * from './types/attacks.ts';
export type * from './types/body.ts';
export type * from './types/defs.ts';
export type * from './types/director.ts';
export type * from './types/events.ts';
export type * from './types/foes.ts';
export type * from './types/growth.ts';
export type * from './types/player.ts';
export type * from './types/run.ts';
