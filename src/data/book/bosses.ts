/** 보스의 글: 처음 만남 쪽지, 도감의 패턴, 감싸기(여는 때와 닦을 것). 수치는 data/에서 읽는다. */
import { METRONOME, WRAP } from '../bosses.ts';
import type { BossId, WrapId } from '../schema.ts';

export interface BossText {
  /** 처음 만났을 때의 쪽지 */
  meet: string;
  does: string;
  wrap: {
    id: WrapId;
    /** 쪽지와 도감의 제목 */
    name: string;
    /** 언제 어떻게 감싸는가와 그러면 어떻게 되는가 */
    how: string;
  };
}

const held = (id: 'unfold' | 'jam' | 'halt' | 'cap'): string =>
  `${WRAP[id].hold}초 멈추고 ${WRAP[id].damageRate}배로 다칩니다.`;

export const BOSS_TEXT: Record<BossId, BossText> = {
  crumple: {
    meet: '선이 보이면 비키세요. 굴러서 돌진합니다.',
    does: '선을 보인 뒤 굴러 돌진하고, 멈추며 종이 조각을 뿌립니다.',
    wrap: {
      id: 'unfold',
      name: '펴기',
      how: `돌진을 마치고 멈췄을 때 몸을 통째로 감싸면 ${held('unfold')}`,
    },
  },
  spill: {
    meet: '발밑에 잉크 웅덩이가 생깁니다. 비키세요.',
    does: '잉크 웅덩이를 만들고 잉크 방울을 부릅니다.',
    wrap: {
      id: 'wipe',
      name: '닦기',
      how: `웅덩이를 통째로 감싸면 지워지고, 보스가 체력의 ${Math.round(WRAP.wipe.bossHp * 100)}%를 잃습니다.`,
    },
  },
  shredder: {
    meet: '빨아들이며 칼날 띠를 긋습니다. 띠를 피하세요.',
    does: '나를 빨아들이고, 화면을 가로지르는 칼날 띠를 긋습니다.',
    wrap: {
      id: 'jam',
      name: '종이 걸림',
      how: `빨아들일 때 몸을 통째로 감싸면 ${held('jam')}`,
    },
  },
  metronome: {
    meet: '부채꼴로 칩니다. 반대쪽으로 옮기거나 멀어지세요.',
    does: `박자에 맞춰 부채꼴로 ${METRONOME.strikes}번 치고 음표 줄을 내보냅니다.`,
    wrap: {
      id: 'halt',
      name: '멈춤',
      how: `추를 끝까지 기울이고 멈춘 동안 몸을 통째로 감싸면 ${held('halt')}`,
    },
  },
  redpen: {
    meet: '빨간 밑줄과 동그라미를 칩니다. 밖으로 피하세요.',
    does: '밑줄을 긋고, 내 둘레에 동그라미를 치고, 글씨를 부릅니다.',
    wrap: {
      id: 'cap',
      name: '뚜껑 닫기',
      how: `동그라미를 그리는 동안 몸을 통째로 감싸면 ${held('cap')}`,
    },
  },
};
