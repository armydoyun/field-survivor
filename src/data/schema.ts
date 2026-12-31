/**
 * id와 데이터 표의 모양. 로직은 없다.
 *
 * data는 sim을 import하지 않으므로 둘이 함께 쓰는 이름은 여기에 둔다.
 * sim/types.ts가 다시 내보내니 render · ui · audio는 sim/types.ts만 보면 된다.
 */

export type WeaponId =
  'pencil' | 'ruler' | 'compass' | 'tack' | 'band' | 'stapler' | 'marker' | 'plane';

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

export type EnemyId = 'dust' | 'bug' | 'blot' | 'clip' | 'pin' | 'smudge';

/** 구겨진 뭉치 · 쏟아진 잉크 · 파쇄기 */
export type BossId = 'crumple' | 'spill' | 'shredder';

/** 적 목록에는 보스도 함께 들어 있다. 무기가 둘을 구별하지 않고 노릴 수 있게 하기 위해서다. */
export type FoeId = EnemyId | BossId;

/** 서기 · 제도사 · 사서 */
export type CharacterId = 'clerk' | 'drafter' | 'librarian';

/** 튼튼한 종이 · 좋은 문구 · 가벼운 손 · 긴 팔 · 용돈 · 다시 쓰기 */
export type MetaId = 'paper' | 'stationery' | 'hand' | 'arm' | 'allowance' | 'rewrite';

export type Branch = 'A' | 'B';

/** 보스를 감쌌을 때 통하는 것: 펴기(구겨진 뭉치) · 닦기(쏟아진 잉크) · 종이 걸림(파쇄기) */
export type WrapId = 'unfold' | 'wipe' | 'jam';

/** 적의 공격: 돌진 · 조각 뿌리기 · 웅덩이 · 소환 · 빨아들이기 · 칼날 띠 · 탄 한 발 */
export type FoeAttack = 'dash' | 'scatter' | 'puddle' | 'summon' | 'suck' | 'blade' | 'shot';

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
  | 'untouched'
  | 'won'
  | 'thirdCoat';

/** 선 색. 모습만 바뀐다. */
export type InkId = 'blue' | 'violet' | 'teal' | 'brown';

/** 처음 한 번만 보이는 안내: 고리 그리기 · 카드 고르기 · 도장 상자 */
export type GuideId = 'loop' | 'choice' | 'chest';

/** 무기 수치. 무기마다 쓰는 칸만 채우고 나머지는 0이다. */
export interface WeaponStats {
  /** 한 번 맞을 때의 피해 */
  damage: number;
  /** 다음 발동까지(초) */
  interval: number;
  /** 발사체 · 휘두르기 · 바늘 수 */
  count: number;
  /** 한 번 발동할 때의 연발 수 */
  burst: number;
  /** 적을 찾거나 발사체가 날아가는 거리 */
  range: number;
  /** 원형 범위의 반지름 */
  radius: number;
  /** 부채꼴 각도(도) */
  arc: number;
  /** 발사체 속도(px/s) 또는 회전 속도(rad/s) */
  speed: number;
  /** 첫 적을 맞힌 뒤 더 뚫는 수 */
  pierce: number;
  /** 튕기는 횟수 */
  bounce: number;
  /** 동시에 놓아 둘 수 있는 수 */
  limit: number;
  /** 범위가 남아 있는 시간(초) */
  duration: number;
  /** 지속 범위가 피해를 주는 간격(초) */
  tick: number;
  /** 띠의 길이와 폭 */
  length: number;
  width: number;
  /** 멈칫하는 시간(초) */
  stun: number;
  /** 밀어내는 거리(px) */
  push: number;
  /** 컴퍼스 바늘이 도는 겹 수 */
  rings: number;
  /** 압정이 터질 때 흩어지는 파편 수 */
  shards: number;
  /** 적을 끌어모으는 반경 */
  pull: number;
  /** 고무줄이 튕길 때 갈라지는 단계 수 */
  split: number;
  /** 형광펜이 남기는 '표시' 시간(초) */
  mark: number;
}

export type StatId = keyof WeaponStats;

export interface EvolutionData {
  name: string;
  text: string;
  /** Lv5 수치 위에 덮어쓴다. */
  stats: Partial<WeaponStats>;
}

export interface WeaponData {
  id: WeaponId;
  name: string;
  text: string;
  /** levels[0]이 Lv1. 다음 칸부터는 바뀌는 값만 적는다. */
  levels: readonly Partial<WeaponStats>[];
  /** '범위'(돋보기 · 제도사)가 곱해지는 칸 */
  areaStats: readonly StatId[];
  /** '개수'(먹지)가 더해지는 칸 */
  countStats: readonly StatId[];
  evolutions?: Record<Branch, EvolutionData>;
}

/**
 * 캐릭터 · 도구 · 영구 강화가 바꾸는 값. 비율은 0.1 = +10%이고, 같은 칸끼리는 더한다.
 * 새 도구나 강화는 데이터에 한 줄을 더하면 적용된다.
 */
export interface Modifiers {
  damage: number;
  /** 무기 주기. 음수면 빨라진다. */
  interval: number;
  area: number;
  count: number;
  speed: number;
  maxHp: number;
  /** 초당 회복 */
  regen: number;
  magnetRate: number;
  magnetFlat: number;
  trail: number;
  loopDamage: number;
  gold: number;
  rerolls: number;
  /** 내 선에 닿아 있는 적의 속도. 음수면 느려진다(보스 제외). */
  inkSlow: number;
  /** 덧그리기의 두 번째 고리가 주는 피해의 비율. 0이면 덧그리지 않는다. */
  echo: number;
  /** 올가미 재사용 시간에 더하는 초. 음수면 짧아진다. */
  loopCooldown: number;
}

export type ModifierId = keyof Modifiers;

export interface PassiveData {
  id: PassiveId;
  name: string;
  text: string;
  maxLevel: number;
  perLevel: Partial<Modifiers>;
  /** 레벨에 비례하지 않는 도구. levels[n-1]이 Lv n의 합계이고 perLevel은 쓰지 않는다. */
  levels?: readonly Partial<Modifiers>[];
}

export interface CharacterData {
  id: CharacterId;
  name: string;
  text: string;
  weapon: WeaponId;
  bonus: Partial<Modifiers>;
  /** 이 보스를 잡으면 풀린다. 없으면 처음부터 쓸 수 있다. */
  unlockedBy?: BossId;
}

export interface MetaData {
  id: MetaId;
  name: string;
  maxLevel: number;
  perLevel: Partial<Modifiers>;
  /** prices[n]은 Lv n에서 n+1로 올리는 골드. maxLevel만큼 있다. */
  prices: readonly number[];
}

export interface EnemyData {
  id: FoeId;
  name: string;
  hp: number;
  speed: number;
  /** 접촉 피해 */
  damage: number;
  xp: number;
  radius: number;
  /** 밀리지 않는다. */
  heavy?: boolean;
}

export interface BossData extends EnemyData {
  id: BossId;
  gold: number;
  /** 이 보스를 잡으면 승리 */
  final?: boolean;
}

/** 덧칠이 바꾸는 값. 비율은 0.1 = +10%. 고른 단계까지의 것을 모두 더한다(data/tiers.ts). */
export interface TierRules {
  /** 일반 적과 정예의 체력. 올가미 피해(보스 제외)에도 같이 곱한다. */
  enemyHp: number;
  /** 초당 등장. 동시 상한은 그대로다. */
  spawnRate: number;
  /** 회복량(초당 회복 · 회복 카드) */
  healing: number;
  /** 보스 패턴의 간격 */
  bossInterval: number;
  /** 올가미 재사용에 더하는 초 */
  loopCooldown: number;
  gold: number;
}

export interface TierData {
  /** 더해지는 조건을 화면에 보이는 한 줄 */
  text: string;
  rules: Partial<TierRules>;
}

export interface StampData {
  id: StampId;
  name: string;
  /** 화면에 보이는 조건. 숫자는 goal에서 만든다. */
  text: string;
  /** 판정에 쓰는 수(마리 · 번 · 개 · 초 · 단계) */
  goal: number;
}

export interface InkData {
  id: InkId;
  name: string;
  /** #rrggbb. 옅은 색은 render가 섞어 만든다. */
  color: string;
  /** 도장이 이만큼 모이면 풀린다. */
  stamps: number;
}

/** 한자리에 모여 나타나는 무리 */
export interface PackData {
  size: number;
  /** 가운데에서 이 거리 안에 흩어진다. */
  radius: number;
}

export interface WaveEntry {
  id: EnemyId;
  /** 마리 수의 비율. 뭉치로 나와도 전체에서 차지하는 몫은 같다. */
  weight: number;
  /** 없으면 한 마리씩 나온다. */
  pack?: PackData;
}

/** 판을 시작할 때 이미 있는 무리 */
export interface OpeningData {
  enemy: EnemyId;
  /** 플레이어에게서 뭉치 가운데까지의 거리 */
  distance: number;
  pack: PackData;
}

export interface WaveData {
  /** 이 줄이 시작되는 시각(초). 다음 줄 전까지 이어진다. */
  from: number;
  /** 초당 등장 수. 뭉치도 마리 수로 센다. */
  rate: number;
  /** 동시 상한 */
  cap: number;
  enemies: readonly WaveEntry[];
  /** 보스가 살아 있어도 등장량을 줄이지 않는다. 최종 보스의 줄은 표의 값이 이미 보스전의 양이다. */
  fixedRate?: boolean;
}

/** 정해진 시각에 한 번 일어나는 사건. 시각 순서로 적는다. */
export type WaveEventData =
  | { at: number; type: 'elite'; enemy: EnemyId; count: number }
  | { at: number; type: 'ring'; enemy: EnemyId; count: number }
  | { at: number; type: 'swarm'; enemy: EnemyId; count: number }
  | { at: number; type: 'boss'; boss: BossId };
