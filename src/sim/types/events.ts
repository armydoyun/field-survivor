/** 규칙이 바깥에 알리는 일. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다. */
import type { BossId, FoeAttack, FoeId, StampId, WeaponId, WrapId } from '../../data/schema.ts';
import type { ChallengeKind, Choice, DamageSource, PickupKind, Point, Rank } from '../types.ts';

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
  /** foe는 때린 것(탄과 웅덩이는 그 주인) */
  | { type: 'hurt'; amount: number; foe: FoeId }
  /**
   * points는 닫힌 고리. absorbed는 흡수한 경험치 수(지운 적의 것 포함), erased는 지운 탄 수.
   * pull은 조인 거리, pulled는 그 거리 덕분에만 닿은 적의 id
   */
  | {
      type: 'loop';
      points: Point[];
      kills: number;
      hits: number;
      absorbed: number;
      erased: number;
      pull: number;
      pulled: number[];
    }
  /** 큰 고리가 남은 적을 from에서 바깥으로 밀쳤다. spots는 밀린 적의 자리. 같은 틱의 loop보다 먼저 온다. */
  | { type: 'shove'; from: Point; spots: Point[] }
  /** 잉크 튐: 얼룩이 튄 자리들. 같은 틱의 loop보다 먼저 온다. */
  | { type: 'splash'; spots: Point[] }
  /** 쉼표가 그어 온 선을 끊었다. points는 버린 선, (x, y)는 플레이어 */
  | { type: 'cut'; x: number; y: number; points: Point[] }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; value: number }
  /** 올가미의 별로 실제로 찬 체력. 가득이면 오지 않는다. */
  | { type: 'heal'; amount: number }
  /** 낙서 상자가 놓였다(drop) · 감싸서 열렸다(open) · 시간이 다 되어 지워졌다(gone) */
  | { type: 'box'; phase: 'drop' | 'open' | 'gone'; x: number; y: number }
  /**
   * 지면 고유 사건. tick 박자 맞추기의 박 · score 빈칸 하나를 채웠거나 박에 맞춰 닫음 ·
   * solved 상을 받음 · end 시간이 다 됨. count는 채운 칸 · 맞춘 수, (x, y)는 일이 난 자리
   */
  | {
      type: 'challenge';
      kind: ChallengeKind;
      phase: 'start' | 'tick' | 'score' | 'miss' | 'solved' | 'end';
      count: number;
      x: number;
      y: number;
      /** miss인 맞춤법만: 옳은 표기 */
      word?: string;
      /** solved인 빈칸 문제만: 칸들의 가운데 */
      blanks?: Point[];
    }
  | { type: 'levelup'; level: number }
  /** 상자는 자동으로 적용된다. 화면은 멈추지 않고 알림만 띄운다. */
  | { type: 'chest'; gains: Choice[] }
  | { type: 'boss'; boss: BossId; phase: 'spawn' | 'down' }
  /** 2초 뒤에 온다. foe는 올 적(보스면 그 보스) */
  | { type: 'forewarn'; kind: 'ring' | 'swarm' | 'march' | 'boss'; foe: FoeId }
  | AttackEvent
  /** 올가미가 괄호를 벗겼다. (x, y)는 적 */
  | { type: 'strip'; x: number; y: number; radius: number }
  /** 박스 테이프가 떼어졌다. (x, y)에서 angle 쪽으로 length만큼의 띠 */
  | { type: 'peel'; x: number; y: number; angle: number; length: number; width: number }
  /** 올가미나 지우개가 지운 적 탄 하나. 올가미면 같은 틱의 loop보다 먼저 온다. */
  | ({ type: 'erase'; owner: FoeId } & Mark)
  /**
   * 감싸기가 통했다. target은 보스의 id, held는 멈춰 있을 시간(닦기는 0).
   * 자리와 크기는 보스의 것이고, 닦기는 지워진 웅덩이의 것이다.
   */
  | ({ type: 'wrap'; wrap: WrapId; boss: BossId; target: number; held: number } & Mark)
  /** 덧그린 고리가 그어졌다. 처음 고리의 loop와 따로 온다. */
  | { type: 'echo'; points: Point[]; kills: number; hits: number }
  /** 제도사의 '반듯!'. points는 넓힌 고리, drawn은 그은 고리. 같은 틱의 loop보다 먼저 온다. */
  | { type: 'neat'; points: Point[]; drawn: Point[] }
  /** 사서의 '정숙'. points는 그은 고리, (x, y)는 그 가운데. 같은 틱의 loop보다 먼저 온다. */
  | { type: 'hush'; points: Point[]; x: number; y: number }
  /** 개구쟁이의 '톡!'. points는 닫힌 고리. 같은 틱의 loop보다 먼저 온다. */
  | { type: 'pop'; points: Point[]; kills: number }
  /** 교정자의 ✓가 붙은 적을 올가미로 지워 경험치가 두 배가 됐다. */
  | { type: 'proof'; x: number; y: number }
  /** 새 도장. 이미 가진 것은 오지 않는다. 화면은 멈추지 않고 알림만 띄운다. */
  | { type: 'stamp'; stamp: StampId }
  | { type: 'end'; result: 'dead' | 'won' };

/**
 * 적의 공격. warn은 예고가 시작된 순간, act는 실제로 시작된 순간이다.
 * 웅덩이와 칼날 띠는 하나마다 하나씩, 여럿이 같은 틱에 온다. 예고 없는 공격은 act만 온다.
 */
export interface AttackEvent extends Point {
  type: 'attack';
  phase: 'warn' | 'act';
  attack: FoeAttack;
  foe: FoeId;
  /** 웅덩이 · 칼날 띠는 Hazard의 id, 나머지는 적의 id */
  target: number;
  angle: number;
  /** warn이면 예고 시간, act면 이어지는 시간(한순간이면 0) */
  duration: number;
}

/** 사라진 것의 마지막 모습. 이미 목록에 없으므로 이벤트가 들고 있다. */
export interface Mark extends Point {
  radius: number;
  angle: number;
}
