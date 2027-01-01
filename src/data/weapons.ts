/** 무기의 레벨별 · 완성형 수치와 글. */
import type { WeaponData, WeaponId, WeaponStats } from './schema.ts';

export const EMPTY_STATS: Readonly<WeaponStats> = {
  damage: 0,
  interval: 0,
  count: 0,
  burst: 0,
  range: 0,
  radius: 0,
  arc: 0,
  speed: 0,
  pierce: 0,
  bounce: 0,
  limit: 0,
  duration: 0,
  tick: 0,
  length: 0,
  width: 0,
  stun: 0,
  push: 0,
  rings: 0,
  shards: 0,
  pull: 0,
  split: 0,
  mark: 0,
  dust: 0,
};

/** '끝까지 관통'. 한 화면에 있을 수 있는 적보다 크다. */
export const THROUGH = 99;

export const WEAPONS: readonly WeaponData[] = [
  {
    id: 'pencil',
    name: '연필',
    text: '가장 가까운 적에게 심을 쏜다.',
    levels: [
      { damage: 24, interval: 0.8, count: 1, range: 320, speed: 560, radius: 4 },
      { damage: 28 },
      { count: 2 },
      { interval: 0.6 },
      { pierce: 1 },
    ],
    areaStats: [],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '샤프',
        text: '가는 심을 쉬지 않고 쏟아 낸다.',
        stats: { interval: 0.2, damage: 17 },
      },
      B: {
        name: '색연필',
        text: '세 갈래로 뻗어 끝까지 뚫는다.',
        stats: { count: 3, pierce: THROUGH, damage: 23 },
      },
    },
  },
  {
    id: 'ruler',
    name: '자',
    text: '가는 쪽으로 넓게 휘두른다.',
    levels: [
      { damage: 13, interval: 1.3, count: 1, radius: 95, arc: 150, push: 24 },
      { damage: 21 },
      { radius: 115 },
      { interval: 1.1 },
      { count: 2 },
    ],
    areaStats: ['radius'],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '줄자',
        text: '길게 뽑아 채찍처럼 후려친다.',
        stats: { radius: 300, arc: 34, damage: 32 },
      },
      B: {
        name: '삼각자',
        text: '세 방향을 한꺼번에 휘두른다.',
        stats: { count: 3, arc: 120, damage: 31, radius: 125 },
      },
    },
  },
  {
    id: 'compass',
    name: '컴퍼스',
    text: '바늘이 주위를 돌며 찌른다.',
    levels: [
      { damage: 11, interval: 0.5, count: 2, radius: 70, speed: 2.8, rings: 1 },
      { damage: 18 },
      { count: 3 },
      { radius: 90 },
      { count: 4, damage: 22 },
    ],
    areaStats: ['radius'],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '큰 원',
        text: '크게 돌며 밀어낸다.',
        stats: { radius: 150, push: 36, damage: 32 },
      },
      B: { name: '겹원', text: '안팎 두 겹이 거꾸로 돈다.', stats: { rings: 2, damage: 38 } },
    },
  },
  {
    id: 'tack',
    name: '압정',
    text: '지나간 자리에 놓고, 밟으면 터진다.',
    levels: [
      { damage: 15, interval: 1.1, count: 1, limit: 6, radius: 40 },
      { damage: 30 },
      { limit: 9 },
      { radius: 55 },
      { interval: 0.7 },
    ],
    areaStats: ['radius', 'pull'],
    countStats: ['count', 'limit'],
    evolutions: {
      A: {
        name: '압정 상자',
        text: '터지면 압정이 사방으로 튄다.',
        stats: { shards: 8, damage: 30 },
      },
      B: {
        name: '자석 압정',
        text: '둘레의 적을 당긴 뒤 터진다.',
        stats: { pull: 110, radius: 60, damage: 18 },
      },
    },
  },
  {
    id: 'band',
    name: '고무줄',
    text: '적과 적 사이를 튕겨 다닌다.',
    levels: [
      { damage: 12, interval: 1.6, count: 1, bounce: 3, range: 360, speed: 480, radius: 5 },
      { damage: 18 },
      { bounce: 5 },
      { count: 2 },
      { interval: 1.35 },
    ],
    areaStats: [],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '새총',
        text: '크고 느린 한 발이 모두 밀친다.',
        stats: {
          count: 1,
          damage: 80,
          bounce: 0,
          pierce: THROUGH,
          radius: 18,
          speed: 260,
          push: 70,
          range: 420,
        },
      },
      B: { name: '뭉치', text: '튕길 때마다 둘로 갈라진다.', stats: { split: 2, damage: 13 } },
    },
  },
  {
    id: 'stapler',
    name: '스테이플러',
    text: '가까운 적에게 연달아 박아 멈칫하게 한다.',
    levels: [
      {
        damage: 19,
        interval: 1.3,
        burst: 3,
        stun: 0.4,
        range: 340,
        speed: 600,
        radius: 8,
        pierce: 1,
      },
      { damage: 32 },
      { burst: 4 },
      { stun: 0.8 },
      { interval: 1 },
    ],
    areaStats: ['pull'],
    countStats: ['burst'],
    evolutions: {
      A: {
        name: '타카',
        text: '쉬지 않고 연달아 박는다.',
        stats: { interval: 0.35, stun: 0.2, pierce: 3 },
      },
      B: {
        name: '제본기',
        text: '맞은 무리를 한데 묶는다.',
        stats: { pull: 90, damage: 65, pierce: 3 },
      },
    },
  },
  {
    id: 'marker',
    name: '형광펜',
    text: '가까운 무리 쪽에 띠를 칠한다.',
    levels: [
      {
        damage: 4,
        interval: 3.4,
        count: 1,
        range: 320,
        length: 220,
        width: 36,
        duration: 0.9,
        tick: 0.3,
      },
      { damage: 5 },
      { duration: 2.1 },
      { count: 2 },
      { width: 42, damage: 6 },
    ],
    areaStats: ['length', 'width'],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '굵은 마커',
        text: '내 잉크 선도 형광 피해를 준다.',
        stats: { width: 58, damage: 6 },
      },
      B: {
        name: '표시',
        text: '칠해진 적은 올가미에 두 배로 아프다.',
        stats: { mark: 4, damage: 9 },
      },
    },
  },
  {
    id: 'plane',
    name: '종이비행기',
    text: '적을 쫓아가 터진다.',
    levels: [
      { damage: 20, interval: 2.4, count: 1, radius: 50, range: 480, speed: 260 },
      { damage: 28 },
      { count: 2 },
      { radius: 65 },
      { interval: 1.9 },
    ],
    areaStats: ['radius'],
    countStats: ['count'],
    evolutions: {
      A: { name: '편대', text: '다섯 대가 한꺼번에 날아간다.', stats: { count: 5, damage: 24 } },
      B: {
        name: '폭격기',
        text: '한 대가 크게 터뜨린다.',
        stats: { count: 1, damage: 65, radius: 125 },
      },
    },
  },
  {
    id: 'eraser',
    name: '지우개',
    text: '다가온 것을 문질러 밀어내고 적 탄을 지운다.',
    levels: [
      {
        damage: 6,
        interval: 1.8,
        count: 1,
        duration: 0.6,
        radius: 34,
        range: 170,
        tick: 0.2,
        speed: 520,
        push: 14,
      },
      { damage: 9 },
      { count: 2 },
      { radius: 46 },
      { interval: 1.3 },
    ],
    areaStats: ['radius'],
    countStats: ['count'],
    evolutions: {
      A: {
        name: '지우개 가루',
        text: '문지른 자리의 가루가 적을 붙잡고 닳게 한다.',
        stats: { dust: 3 },
      },
      B: {
        name: '모래 지우개',
        text: '하나로 합쳐 가장 큰 적을 따라다니며 문지른다.',
        stats: { count: 1, damage: 12, range: 420, speed: 320 },
        locks: ['count'],
      },
    },
  },
];

export function weaponData(id: WeaponId): WeaponData {
  const data = WEAPONS.find((weapon) => weapon.id === id);
  if (!data) throw new Error(`무기 데이터가 없다: ${id}`);
  return data;
}
