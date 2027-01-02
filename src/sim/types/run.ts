/** 계약: 판 전체의 상태(GameState) · 판의 설정 · 통계. */
import type {
  BossId,
  CharacterId,
  MetaId,
  Modifiers,
  StageId,
  StampId,
  WeaponId,
  WrapId,
} from '../../data/schema.ts';
import type { Hazard, Shot, Zone } from './attacks.ts';
import type { Challenge, Director, DoodleBox } from './director.ts';
import type { GameEvent } from './events.ts';
import type { Enemy } from './foes.ts';
import type { Choice, LassoSlot, PassiveSlot, Pickup, WeaponSlot } from './growth.ts';
import type { Echo, PaintPool, Player, Trail } from './player.ts';

/** 가려는 방향. 길이는 상관없다(빠르기는 늘 같다). 둘 다 0이면 선다. */
export interface Input {
  x: number;
  y: number;
}

export interface RunConfig {
  seed: number;
  characterId: CharacterId;
  /** 영구 강화 레벨. 적지 않은 것은 0이다. */
  meta: Partial<Record<MetaId, number>>;
  /** 덧칠 단계. 0(적지 않음)은 덧칠 없음 */
  tier?: number;
  /** 지면. 적지 않으면 1지면 '모눈' */
  stage?: StageId;
  /** 이미 가진 도장. 이 판에서 다시 알리지 않는다. */
  stamps?: readonly StampId[];
}

export type Status = 'running' | 'choosing' | 'dead' | 'won';

/** 이번 판의 낙서: 결과 화면이 그림 한 장으로 그린다. 좌표는 정수. 규칙은 읽지 않는다. */
export interface Doodle {
  /** 지나온 길의 꺾이는 점. x, y를 이어 붙인다. 마지막 점은 아직 옮겨질 수 있다. */
  path: number[];
  /** 마지막 토막에 합쳐진 점. 합친 선이 이 점들에서 벗어나지 않게 한다. */
  merged: number[];
  /** 적을 지운 고리. 첫 점(x, y) 뒤로는 앞 점과의 차이(dx, dy) */
  loops: number[][];
  /** 보스를 잡은 자리. x, y를 이어 붙인다. */
  bosses: number[];
}

export type PracticeStep = 'move' | 'wrap' | 'box' | 'grow' | 'done';

/** 연습장의 지금 걸음. x, y는 가야 할 자리(먼지 · 상자 · 별의 가운데), since는 걸음이 시작한 시각 */
export interface Practice {
  step: PracticeStep;
  x: number;
  y: number;
  since: number;
}

export interface GameState {
  /** 연습장의 판에만 있다. 저장하지 않는다. */
  practice?: Practice;
  readonly config: Readonly<Required<RunConfig>>;
  /** 초 */
  time: number;
  status: Status;
  /** 난수 상태. sim/rng.ts만 바꾼다. */
  rng: number;
  /** 다음에 만들 것의 id. 한 판 안에서 겹치지 않는다. */
  nextId: number;
  player: Player;
  trail: Trail;
  /** 덧그리기가 곧 다시 그을 고리. 화면은 옅게 미리 보여 준다. */
  echoes: Echo[];
  /** 화가가 남긴 물감. 오래된 것부터 */
  pools: PaintPool[];
  /** 일반 적 · 정예 · 보스가 함께 들어 있다. */
  enemies: Enemy[];
  shots: Shot[];
  hazards: Hazard[];
  zones: Zone[];
  pickups: Pickup[];
  /** 아직 열리지 않은 낙서 상자 */
  boxes: DoodleBox[];
  /** 하고 있는 지면 고유 사건. 없거나 하나다. */
  challenges: Challenge[];
  weapons: WeaponSlot[];
  passives: PassiveSlot[];
  lasso: LassoSlot;
  /** 캐릭터 · 도구 · 영구 강화를 더한 값. 성장할 때 다시 계산한다. */
  mods: Modifiers;
  /** status === 'choosing'일 때만 있다. */
  choices: Choice[] | null;
  director: Director;
  stats: RunStats;
  doodle: Doodle;
  /** step · choose · reroll이 시작할 때 비운다. 부른 쪽은 돌아온 직후에 읽는다. */
  events: GameEvent[];
}

/**
 * 피해를 준 것. loop 올가미(닦기 포함) · echo 덧그린 고리 · paint 화가의 물감 · item 수정액.
 * echo와 paint로 지운 것은 흡수되지 않고, item은 피해 통계에 넣지 않는다.
 */
export type DamageSource = WeaponId | 'loop' | 'echo' | 'splash' | 'paint' | 'item';

export interface RunStats {
  kills: number;
  loops: number;
  /** 올가미 한 번에 가장 많이 지운 수 */
  loopBest: number;
  loopKills: number;
  /** 지우개로 지운 수 */
  rubbed: number;
  /** 테이프에 붙어 있던 적을 올가미 한 번에 가장 많이 지운 수 */
  stuckBest: number;
  damage: Partial<Record<DamageSource, number>>;
  bosses: BossId[];
  /** 선택지 · 보스에서 얻은 골드. 처치와 시간 몫은 earnedGold()가 더한다. */
  bonusGold: number;
  /** 감싸기가 통한 횟수 */
  wraps: Partial<Record<WrapId, number>>;
  /** 마지막으로 맞은 뒤(또는 시작한 뒤) 지난 시간 */
  unhurt: number;
  /** 이 판에서 새로 찍은 도장. 골드는 판이 끝날 때 app이 준다. */
  stamps: StampId[];
}
