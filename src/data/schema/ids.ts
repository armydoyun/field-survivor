/** 모든 id. 무기 · 도구 · 적 · 보스 · 도장 등을 더할 때 가장 먼저 고친다. */

export type WeaponId =
  | 'pencil'
  | 'ruler'
  | 'compass'
  | 'tack'
  | 'band'
  | 'stapler'
  | 'marker'
  | 'plane'
  | 'eraser'
  | 'tape';

export type PassiveId =
  | 'lead'
  | 'coffee'
  | 'lens'
  | 'shoes'
  | 'magnet'
  | 'bandage'
  | 'inkwell'
  | 'carbon'
  // 올가미 도구: 풀 · 덧그리기 · 압지
  | 'glue'
  | 'echo'
  | 'blotter';

export type EnemyId =
  | 'dust'
  | 'bug'
  | 'blot'
  | 'clip'
  | 'pin'
  | 'smudge'
  // 오선지: 음표 · 쌍음표 · 쉼표 · 스타카토
  | 'note'
  | 'pair'
  | 'rest'
  | 'staccato'
  // 원고지: 괄호 · 느낌표 · 말줄임표 · 흘림 글씨
  | 'paren'
  | 'bang'
  | 'ellipsis'
  | 'cursive';

/** 구겨진 뭉치 · 쏟아진 잉크 · 파쇄기 · 메트로놈(오선지) · 빨간 펜(원고지) */
export type BossId = 'crumple' | 'spill' | 'shredder' | 'metronome' | 'redpen';

/** 지면: 모눈 · 오선지 · 원고지 */
export type StageId = 'grid' | 'staff' | 'manuscript';

/** 바탕 종이의 줄: 모눈 · 오선 · 원고지 */
export type PaperId = 'grid' | 'staff' | 'manuscript';

/** 적 목록에는 보스도 함께 들어 있다. 무기가 둘을 구별하지 않고 노릴 수 있게 하기 위해서다. */
export type FoeId = EnemyId | BossId;

/** 서기 · 제도사 · 사서 · 화가 · 개구쟁이 · 교정자 */
export type CharacterId =
  'clerk' | 'drafter' | 'librarian' | 'painter' | 'prankster' | 'proofreader';

/** 튼튼한 종이 · 좋은 문구 · 가벼운 손 · 긴 팔 · 용돈 · 다시 쓰기 */
export type MetaId = 'paper' | 'stationery' | 'hand' | 'arm' | 'allowance' | 'rewrite';

export type Branch = 'A' | 'B';

/** 보스를 감쌌을 때 통하는 것: 펴기(구겨진 뭉치) · 닦기(쏟아진 잉크) · 종이 걸림(파쇄기) · 멈춤(메트로놈) · 뚜껑 닫기(빨간 펜) */
export type WrapId = 'unfold' | 'wipe' | 'jam' | 'halt' | 'cap';

/** 적의 공격: 돌진 · 조각 뿌리기 · 웅덩이 · 소환 · 빨아들이기 · 칼날 띠 · 탄 한 발 · 박자 부채 · 늘임표 · 터짐 · 밑줄 · 동그라미 */
export type FoeAttack =
  | 'dash'
  | 'scatter'
  | 'puddle'
  | 'summon'
  | 'suck'
  | 'blade'
  | 'shot'
  | 'beat'
  | 'hold'
  | 'burst'
  | 'underline'
  | 'circle';

/** 도장(업적). 이름과 조건은 data/stamps.ts */
export type StampId =
  | 'firstLoop'
  | 'bigLoop'
  | 'hugeLoop'
  | 'hundredLoops'
  | 'evolved'
  | 'fourEvolved'
  | 'unfold'
  | 'wipe'
  | 'jam'
  | 'halt'
  | 'untouched'
  | 'won'
  | 'finale'
  | 'thirdCoat'
  | 'crumbs'
  | 'stuck'
  | 'cap'
  | 'proofed';

/** 선 색. 모습만 바뀐다. */
export type InkId = 'blue' | 'violet' | 'teal' | 'brown';

/** 낙서 상자에서 나오는 문구 아이템: 사탕 · 빗자루 · 수정액 */
export type ItemId = 'candy' | 'broom' | 'whiteout';

/** 처음 한 번만 보이는 안내: 고리 그리기 · 카드 고르기 · 도장 상자 */
export type GuideId = 'loop' | 'choice' | 'chest';

/** 처음 만난 것의 쪽지: 적 · 보스, 감싸기, 낙서 상자, 완성형 카드, 덧칠 */
export type NoteId = `foe:${FoeId}` | `wrap:${WrapId}` | 'box' | 'evolve' | 'coat';

/** 몸에 표시가 붙는 상태 */
export type FoeStatusId = 'slow' | 'stun' | 'hush' | 'check';

/** 나에게 표시가 붙는 상태 */
export type MyStatusId = 'fast';

/** 올가미의 완성 둘: 소용돌이 · 잉크 튐 */
export type LoopForm = 'swirl' | 'splash';
