/** 지키고 붙잡는 무기(지우개 · 테이프)의 수치와 글. 목록은 weapons.ts가 하나로 잇는다. */
import type { WeaponData } from './schema.ts';

export const GUARD_WEAPONS: readonly WeaponData[] = [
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
      { damage: 8 },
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
        stats: { count: 1, damage: 20, range: 420, speed: 320 },
        locks: ['count'],
      },
    },
  },
  {
    id: 'tape',
    name: '테이프',
    text: '가까운 무리 앞에 띠를 붙여 밟은 적을 멈칫하게 한다.',
    levels: [
      {
        damage: 10,
        interval: 4,
        count: 1,
        length: 120,
        width: 26,
        stun: 1,
        duration: 2.5,
        range: 260,
      },
      { stun: 1.5 },
      { length: 170 },
      { count: 2 },
      { interval: 3.2 },
    ],
    areaStats: ['length', 'width'],
    countStats: ['count'],
    evolutions: {
      A: { name: '양면테이프', text: '붙은 적에게 닿은 적도 붙는다.', stats: { chain: 1 } },
      B: {
        name: '박스 테이프',
        text: '넓게 붙고, 떼어질 때 붙었던 적이 모두 다친다.',
        stats: { length: 230, width: 44, snap: 50 },
      },
    },
  },
];
