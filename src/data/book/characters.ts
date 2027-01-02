/** 캐릭터의 글: 도감의 요령과 알아 둘 것(특성은 data/characters.ts의 text). */
import { HUSH, NEAT, PAINT, PROOF, QUICK } from '../habits.ts';
import { LOOP } from '../rules.ts';
import type { CharacterId } from '../schema.ts';

export interface CharacterText {
  tip: string;
  know: string;
}

export const CHARACTER_TEXT: Record<CharacterId, CharacterText> = {
  clerk: {
    tip: `긴 선으로 크게 도세요. 한 번에 ${LOOP.bigKills}마리를 지우면 둘레의 적이 밀려납니다.`,
    know: '서 있으면 선이 짧아집니다. 계속 움직이세요.',
  },
  drafter: {
    tip: `동그랗게 도세요. 지우는 넓이가 ${NEAT.scale}배로 커집니다.`,
    know: '감싸기와 상자 열기는 내가 그은 고리만 셉니다.',
  },
  librarian: {
    tip: `적이 몰릴 때 닫으면 둘레의 적이 ${HUSH.hold}초 멈춥니다.`,
    know: `보스는 멈추지 않습니다. 한 번 멈춘 적은 ${HUSH.again}초 안에 다시 멈추지 않습니다.`,
  },
  painter: {
    tip: '적이 몰려오는 길목을 감싸면 뒤따라오는 적도 물감에 다칩니다.',
    know: `물감은 ${PAINT.most}장까지 남습니다. 덧그린 고리는 물감을 남기지 않습니다.`,
  },
  prankster: {
    tip: `하나라도 지우면 ${QUICK.hold}초 빨라집니다. 작게 자주 닫아 보세요.`,
    know: '빈 고리는 빨라지지 않습니다.',
  },
  proofreader: {
    tip: `선으로 먼저 스치고 ${PROOF.hold}초 안에 감싸면 경험치가 ${PROOF.xpRate}배입니다.`,
    know: '보스에게는 교정 표시가 붙지 않습니다.',
  },
};
