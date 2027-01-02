/** 보스의 체력 · 골드와 패턴 수치, 감싸기 수치. */
import type { BossData, BossId } from './schema.ts';

/** 이름 · 체력 · 골드는 GAME.md 9 · 10절. 보스의 체력과 피해에는 시간 배율이 없다. */
export const BOSSES: readonly BossData[] = [
  {
    id: 'crumple',
    name: '구겨진 뭉치',
    hp: 1100,
    speed: 70,
    damage: 15,
    xp: 40,
    radius: 46,
    heavy: true,
    gold: 50,
  },
  {
    id: 'spill',
    name: '쏟아진 잉크',
    hp: 1500,
    speed: 45,
    damage: 16,
    xp: 80,
    radius: 56,
    heavy: true,
    gold: 100,
  },
  {
    id: 'shredder',
    name: '파쇄기',
    hp: 4000,
    speed: 40,
    damage: 14,
    xp: 0,
    radius: 64,
    heavy: true,
    gold: 200,
  },
  {
    id: 'metronome',
    name: '메트로놈',
    hp: 6500,
    // 끌어당기지 못하므로 파쇄기보다 빨리 따라온다. 느리면 멀리서 피하기만 하는 싸움이 된다.
    speed: 60,
    damage: 20,
    xp: 0,
    radius: 56,
    heavy: true,
    gold: 200,
  },
  {
    id: 'redpen',
    name: '빨간 펜',
    hp: 10000,
    speed: 55,
    damage: 20,
    xp: 0,
    radius: 56,
    heavy: true,
    gold: 200,
  },
];

/** 화면 밖으로 이만큼 멀어지면 서둘러 따라온다. */
export const CHASE = { far: 560, haste: 3 } as const;

/** 구겨진 뭉치: 걷다가 예고선을 긋고 굴러 돌진한다. 멈출 때마다 종이 조각을 뿌린다. */
export const CRUMPLE = {
  walk: 2.4,
  triggerRange: 480,
  windup: 1,
  dashSpeed: 480,
  dashTime: 0.95,
  rest: 1.8,
  scraps: 10,
  scrapSpeed: 150,
  scrapRadius: 7,
  scrapDamage: 7,
  scrapLife: 3,
} as const;

/** 쏟아진 잉크: 바닥에 웅덩이를 만들고 잉크 방울을 부른다. */
export const SPILL = {
  puddleFirst: 2,
  puddleEvery: 3.6,
  puddles: 4,
  /** 첫 웅덩이는 플레이어 발밑, 나머지는 이 거리 안 */
  spread: 210,
  puddleRadius: 52,
  puddleWarn: 1.2,
  puddleLife: 3.5,
  puddleDamage: 10,
  summonFirst: 6,
  summonEvery: 12,
  summons: 3,
  /** 부른 방울이 이만큼 살아 있으면 더 부르지 않는다. */
  summonLimit: 8,
  summonGap: 30,
} as const;

/** 파쇄기: 빨아들이고, 칼날 띠를 긋는다. 체력이 절반 아래면 더 빠르다. */
export const SHREDDER = {
  walk: 4,
  windup: 0.8,
  suckTime: 3.5,
  /** 플레이어를 끌어당기는 속도. 플레이어보다 느리다. */
  pull: 90,
  rest: 1.2,
  bladeFirst: 2,
  bladeEvery: 4.5,
  blades: 2,
  /** 띠가 놓이는 방향의 수. 4면 가로 · 세로 · 두 대각선 */
  bladeAngles: 4,
  bladeLength: 1700,
  bladeWidth: 54,
  bladeWarn: 1.2,
  bladeLife: 0.35,
  bladeDamage: 10,
  /** 플레이어를 겨누지 않는 띠가 비켜 가는 거리 */
  bladeOffset: 210,
  /** 체력이 이 비율 아래면 화난다. */
  rageAt: 0.5,
  rageHaste: 1.4,
  rageBlades: 3,
} as const;

/** 메트로놈: 박자에 맞춰 부채꼴로 치고, 음표 줄을 내보내고, 늘임표에서 멈춘다. */
export const METRONOME = {
  strikeFirst: 2,
  strikeEvery: 4.5,
  /** 이어서 치는 부채의 수와 사이(초) */
  strikes: 3,
  strikeGap: 0.8,
  fanRadius: 280,
  /** 부채의 반각과, 가운데를 플레이어에게서 비키는 각. 둘의 차이만큼 반대편으로 옮기거나 반경 밖으로 물러나면 피한다. */
  fanHalf: (40 * Math.PI) / 180,
  fanAside: (20 * Math.PI) / 180,
  fanWarn: 1.2,
  fanLife: 0.2,
  fanDamage: 16,
  marchFirst: 6,
  marchEvery: 12,
  rowLength: 5,
  /** 줄이 지나는 자리와 몸 사이의 틈 */
  rowGap: 30,
  /** 부른 음표가 이만큼 살아 있으면 더 부르지 않는다. */
  marchLimit: 15,
  holdFirst: 12,
  holdEvery: 12,
  /** 추를 천천히 끝까지 기울이는 시간과, 기울인 채 멈춘 시간. 화가 나도 줄지 않는다. 둘을 합쳐야 한 바퀴를 돌 수 있다. */
  holdWarn: 1.8,
  holdTime: 2,
  /** 체력이 이 비율 아래면 박자가 빨라진다. */
  rageAt: 0.5,
  rageHaste: 1.4,
  /** 추의 기울기(1이 끝까지): 칠 때, 쉴 때. 한 틱에 따라가는 비율 */
  strikeTilt: 0.8,
  idleTilt: 0.35,
  tiltEase: 0.16,
} as const;

/** 빨간 펜: 원고지 줄에 밑줄을 긋고, 내 둘레에 동그라미를 치고, 글씨를 부른다(UPDATE-11.md 4절). */
export const REDPEN = {
  underlineFirst: 2,
  underlineEvery: 5,
  underlineWarn: 1.2,
  underlineLife: 0.25,
  underlineDamage: 17,
  underlineWidth: 40,
  underlineLength: 1700,
  /** 두 번째 밑줄은 이만큼 위나 아래 */
  underlineApart: 150,
  /** 원고지 줄의 간격과 칸 가운데의 높이(render/paper-manuscript.ts의 칸과 같다) */
  rowPitch: 50,
  rowMiddle: 25,
  circleFirst: 9,
  circleEvery: 11,
  circleRadius: 170,
  /** 화나면 두 겹이다. 바깥 원의 안까지 아프다. */
  circleOuter: 230,
  /** 겨누는 시간(아직 감싸기가 통하지 않는다)과 그리는 시간(이때 통한다). 화가 나도 줄지 않는다. */
  aim: 1,
  draw: 3.2,
  circleLife: 0.2,
  circleDamage: 28,
  summonFirst: 6,
  summonEvery: 13,
  /** 부르는 것과, 나를 보는 방향에서 벌린 각. 각각 summonEach만큼 좌우에 */
  summons: [
    ['paren', Math.PI / 2],
    ['cursive', (Math.PI * 3) / 4],
  ],
  summonEach: 2,
  /** 부른 것이 이만큼 살아 있으면 더 부르지 않는다. */
  summonLimit: 8,
  /** 몸 가장자리에서 부른 글씨까지 */
  summonGap: 40,
  /** 체력이 이 비율 아래면 화난다. 패턴의 간격이 줄고 원이 두 겹이 된다. */
  rageAt: 0.5,
  rageInterval: 0.7,
} as const;

/**
 * 보스를 감싸기(UPDATE-1.md 2절). 몸 전체가 고리 안에 들어와야 한다.
 * hold는 기절 · 멈춤 시간이고, 그동안 받는 피해에 damageRate를 곱한다.
 */
export const WRAP = {
  /** 같은 보스에게 다시 통하기까지. 닦기에는 없다. */
  cooldown: 10,
  unfold: { hold: 3, damageRate: 1.5 },
  jam: { hold: 4, damageRate: 1.5 },
  halt: { hold: 4, damageRate: 1.5 },
  cap: { hold: 4, damageRate: 1.5 },
  /** 웅덩이 하나를 지울 때 보스가 잃는 최대 체력의 비율 */
  wipe: { bossHp: 0.05 },
} as const;

export function bossData(id: BossId): BossData {
  const data = BOSSES.find((boss) => boss.id === id);
  if (!data) throw new Error(`보스 데이터가 없다: ${id}`);
  return data;
}
