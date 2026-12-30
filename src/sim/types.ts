/**
 * 계약. 모든 폴더가 이 파일을 기준으로 맞물린다(ARCHITECTURE.md 4절).
 * 이후 변경은 추가만 하고, 바꾸거나 지워야 하면 보고에 적는다.
 *
 * 규칙 함수는 sim/index.ts가 내보낸다: createRun · step · choose · reroll.
 * render · ui · audio는 GameState를 읽기만 한다.
 */
import type {
  BossId,
  Branch,
  CharacterId,
  EnemyId,
  FoeId,
  MetaId,
  Modifiers,
  PassiveId,
  WeaponId,
  WeaponStats,
} from '../data/schema.ts';

export type { BossId, Branch, CharacterId, EnemyId, FoeId, MetaId, Modifiers, PassiveId };
export type { WeaponId, WeaponStats };
/** 무기와 적을 만들 때 쓰는 나머지 절반의 계약 */
export type * from './defs.ts';

export interface Point {
  x: number;
  y: number;
}

export interface Input {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export interface RunConfig {
  seed: number;
  characterId: CharacterId;
  /** 영구 강화 레벨. 적지 않은 것은 0이다. */
  meta: Partial<Record<MetaId, number>>;
}

export type Status = 'running' | 'choosing' | 'dead' | 'won';

export interface GameState {
  readonly config: Readonly<RunConfig>;
  /** 초 */
  time: number;
  status: Status;
  /** 난수 상태. sim/rng.ts만 바꾼다. */
  rng: number;
  /** 다음에 만들 것의 id. 한 판 안에서 겹치지 않는다. */
  nextId: number;
  player: Player;
  trail: Trail;
  /** 일반 적 · 정예 · 보스가 함께 들어 있다. */
  enemies: Enemy[];
  shots: Shot[];
  hazards: Hazard[];
  zones: Zone[];
  pickups: Pickup[];
  weapons: WeaponSlot[];
  passives: PassiveSlot[];
  /** 캐릭터 · 도구 · 영구 강화를 더한 값. 성장할 때 다시 계산한다. */
  mods: Modifiers;
  /** status === 'choosing'일 때만 있다. */
  choices: Choice[] | null;
  /** 무엇 때문에 고르는 중인지 */
  choiceSource: ChoiceSource | null;
  director: Director;
  stats: RunStats;
  /** step · choose · reroll이 시작할 때 비운다. 부른 쪽은 돌아온 직후에 읽는다. */
  events: GameEvent[];
}

/** 움직이는 모든 것. px · py는 직전 틱의 자리로, 화면이 틱 사이를 메울 때 쓴다. */
export interface Body extends Point {
  px: number;
  py: number;
  radius: number;
}

export interface Player extends Body {
  hp: number;
  maxHp: number;
  /** 마지막으로 움직인 방향(단위 벡터). 멈춰도 남는다. */
  facing: Point;
  moving: boolean;
  /** 남은 피격 무적 시간 */
  invulnerable: number;
  level: number;
  xp: number;
  /** 다음 레벨까지 필요한 양 */
  xpNeed: number;
  rerolls: number;
}

/** 잉크 선. points는 오래된 것부터이고 마지막 점이 머리(플레이어 자리)다. */
export interface Trail {
  points: Point[];
  length: number;
  maxLength: number;
  /** 다시 판정하기까지 남은 시간. 0보다 크면 선을 흐리게 그린다. */
  cooldown: number;
}

export type Rank = 'normal' | 'elite' | 'boss';

export interface Enemy extends Body {
  readonly id: number;
  type: FoeId;
  rank: Rank;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xp: number;
  /** 밀리지 않는다. */
  heavy: boolean;
  /** 바라보거나 돌진하는 방향 */
  angle: number;
  phase: EnemyPhase;
  /** 지금 phase의 남은 시간 */
  timer: number;
  /** 태어난 뒤 지난 시간 */
  age: number;
  push: Point;
  /** 남은 멈칫 시간. 그동안 움직이지 않는다. */
  stun: number;
  /** 남은 '표시' 시간(형광펜 완성형 B) */
  marked: number;
  /** 몸에 붙은 돌진 예고. 언제나 빨간색으로 그린다. */
  warning: Warning | null;
  /** 이 적을 지운 공격. 살아 있으면 null */
  killer: DamageSource | null;
  /** 행동 파일이 자유롭게 쓰는 기억 */
  memory: Record<string, number>;
}

/** move 다가감 · windup 예고 · act 돌진 등 실행 · rest 숨 고르기 */
export type EnemyPhase = 'move' | 'windup' | 'act' | 'rest';

export interface Warning {
  angle: number;
  length: number;
  width: number;
  /** 0에서 시작해 1이 되면 실행한다. */
  progress: number;
}

/** 내 발사체 */
export interface Shot extends Body {
  readonly id: number;
  weapon: WeaponId;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  bounce: number;
  life: number;
  stun: number;
  push: number;
  /** 이미 맞힌 적 */
  hitIds: number[];
  memory: Record<string, number>;
}

/** 원, 또는 (x, y)에서 angle 쪽으로 뻗은 띠 */
export type Shape =
  | { type: 'circle'; radius: number }
  | { type: 'band'; angle: number; length: number; width: number };

/** 적 탄 · 예고 범위 · 웅덩이 · 칼날 띠. 언제나 빨간색으로 그린다. */
export interface Hazard extends Point {
  readonly id: number;
  /** 만든 쪽. 그림을 고를 때 쓴다. */
  owner: FoeId;
  px: number;
  py: number;
  vx: number;
  vy: number;
  shape: Shape;
  damage: number;
  /** 남은 예고 시간. 0이 되기 전에는 아프지 않다. */
  warn: number;
  /** 처음 예고 시간. 진행률을 그릴 때 쓴다. */
  warnTotal: number;
  /** 예고가 끝난 뒤 남은 시간 */
  life: number;
  /** 올가미로 지울 수 있고, 맞히면 사라진다(탄). */
  isBullet: boolean;
}

/** 내 지속 범위: 압정, 형광펜 띠, 폭발 */
export interface Zone extends Point {
  readonly id: number;
  weapon: WeaponId;
  shape: Shape;
  damage: number;
  /** 남은 시간과 처음 시간 */
  life: number;
  lifeTotal: number;
  /** 다음 피해까지 */
  timer: number;
  memory: Record<string, number>;
}

/** xp 경험치 · star 별 · chest 도장 상자 */
export type PickupKind = 'xp' | 'star' | 'chest';

export interface Pickup extends Body {
  readonly id: number;
  kind: PickupKind;
  /** 경험치. 상자는 0 */
  value: number;
  /** 끌려오는 속도. 0이면 가만히 있다. */
  pull: number;
  /** 올가미에 들었다. 같은 틱에 바로 먹는다. */
  absorbed: boolean;
}

export interface WeaponSlot {
  id: WeaponId;
  level: number;
  evolution: Branch | null;
  /** 다음 발동까지 */
  cooldown: number;
  /** 무기 파일이 자유롭게 쓰는 기억(회전 각도, 남은 연발 등) */
  memory: Record<string, number>;
}

export interface PassiveSlot {
  id: PassiveId;
  level: number;
}

export type ChoiceSource = 'levelup' | 'chest';

/** level은 고른 뒤의 레벨이다. 1이면 새로 얻는다. */
export type Choice =
  | { kind: 'weapon'; id: WeaponId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'evolve'; id: WeaponId; branch: Branch }
  | { kind: 'heal'; amount: number }
  | { kind: 'gold'; amount: number };

export interface Director {
  /** 쌓인 등장량. 1이 넘을 때마다 하나 나온다. */
  debt: number;
  /** 다음에 일어날 WaveEventData의 순번 */
  nextEvent: number;
}

/** 피해를 준 것. 'loop'은 올가미다. */
export type DamageSource = WeaponId | 'loop';

export interface RunStats {
  kills: number;
  loops: number;
  /** 올가미 한 번에 가장 많이 지운 수 */
  loopBest: number;
  loopKills: number;
  damage: Partial<Record<DamageSource, number>>;
  bosses: BossId[];
  /** 선택지 · 보스에서 얻은 골드. 처치와 시간 몫은 earnedGold()가 더한다. */
  bonusGold: number;
}

export type GameEvent =
  | {
      type: 'fire';
      weapon: WeaponId;
      x: number;
      y: number;
      angle: number;
      /** 부채꼴 · 범위 공격이 실제로 닿은 크기. 발사체는 0 */
      radius: number;
      arc: number;
    }
  | { type: 'hit'; target: number; source: DamageSource; x: number; y: number; amount: number }
  | ({ type: 'kill'; target: number; source: DamageSource; enemy: FoeId; rank: Rank } & Mark)
  | { type: 'hurt'; amount: number }
  /** points는 닫힌 고리. absorbed는 흡수한 경험치 수, erased는 지운 탄 수 */
  | { type: 'loop'; points: Point[]; kills: number; hits: number; absorbed: number; erased: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; value: number }
  | { type: 'levelup'; level: number }
  | { type: 'chest'; gains: Choice[] }
  | { type: 'boss'; boss: BossId; phase: 'spawn' | 'down' }
  | { type: 'end'; result: 'dead' | 'won' };

/** 사라진 것의 마지막 모습. 이미 목록에 없으므로 이벤트가 들고 있다. */
export interface Mark extends Point {
  radius: number;
  angle: number;
}
