/** 적의 글: 처음 만남 쪽지 한 줄과 도감의 하는 일 · 올가미로 · 무기로. 수치는 data/에서 읽는다. */
import { BANG, ELLIPSIS, PAIR, enemyData } from '../enemies.ts';
import type { EnemyId } from '../schema.ts';

export interface FoeText {
  /** 처음 만났을 때의 쪽지 */
  meet: string;
  does: string;
  lasso: string;
  weapon: string;
}

const NORMAL = '보통처럼 다칩니다.';
const ERASED = '감싸면 지워집니다.';

export const FOE_TEXT: Record<EnemyId, FoeText> = {
  dust: {
    meet: '곧장 걸어옵니다. 고리로 감싸면 지워져요.',
    does: '나를 보고 곧장 걸어옵니다.',
    lasso: ERASED,
    weapon: NORMAL,
  },
  bug: {
    meet: '좌우로 흔들리며 빠르게 다가옵니다.',
    does: '좌우로 꺾으며 빠르게 다가옵니다.',
    lasso: ERASED,
    weapon: NORMAL,
  },
  blot: {
    meet: '지우면 작은 둘로 갈라집니다.',
    does: '지워지면 작은 방울 둘로 갈라집니다.',
    lasso: '작은 것은 다시 갈라지지 않습니다.',
    weapon: '무기로 지워도 갈라집니다.',
  },
  clip: {
    meet: '선이 보이면 옆으로 피하세요. 돌진해 옵니다.',
    does: '멈춰서 선을 보인 뒤 그대로 돌진합니다.',
    lasso: ERASED,
    weapon: NORMAL,
  },
  pin: {
    meet: '멀리서 빨간 점을 쏩니다. 고리는 점도 지워요.',
    does: '거리를 두고 빨간 점을 쏩니다. 다가가면 물러납니다.',
    lasso: '고리 안의 빨간 점도 함께 지워집니다.',
    weapon: NORMAL,
  },
  smudge: {
    meet: '느리지만 단단합니다. 여러 번 감싸야 할 수 있어요.',
    does: '느리게 걸어오고 아주 단단합니다.',
    lasso: '처음에는 한 번으로 지워지지 않습니다.',
    weapon: '밀려나지 않습니다.',
  },
  note: {
    meet: `${enemyData('note').group}개가 한 줄로 곧게 지나갑니다.`,
    does: `${enemyData('note').group}개가 한 줄로, 나타날 때 내가 있던 쪽으로 지나갑니다.`,
    lasso: ERASED,
    weapon: '밀려나도 가던 쪽으로 갑니다.',
  },
  pair: {
    meet: '가운데 이어진 선에 닿아도 아픕니다.',
    does: '둘이 선으로 이어져 걸어옵니다. 그 선도 아픕니다.',
    lasso: `둘을 한 고리에 지우면 경험치가 ${PAIR.togetherXp}배입니다.`,
    weapon: '하나를 지우면 이어진 선이 사라집니다.',
  },
  rest: {
    meet: '가까이 가면 내 선이 끊깁니다. 멀리서 감싸세요.',
    does: '아주 느립니다. 가까이 가면 내 선이 끊깁니다. 몸은 아프지 않습니다.',
    lasso: '멀찍이 크게 감싸야 합니다. 단단해서 한 번으로는 모자랄 수 있습니다.',
    weapon: '보통처럼 다칩니다. 멈칫한 동안에는 선을 끊지 않습니다.',
  },
  staccato: {
    meet: '내릴 자리를 먼저 보여 주고 뛰어옵니다.',
    does: '서 있다가 내릴 자리를 보여 주고 박자에 맞춰 뜁니다.',
    lasso: '서 있을 때 감싸기 쉽습니다.',
    weapon: NORMAL,
  },
  paren: {
    meet: '두 번 감싸야 지워집니다.',
    does: '괄호에 싸인 채 천천히 걸어옵니다.',
    lasso: '첫 고리는 괄호만 벗깁니다. 두 번째에 다칩니다.',
    weapon: '괄호와 상관없이 다칩니다.',
  },
  bang: {
    meet: '감싸면 불이 붙어 터집니다. 얼른 비키세요.',
    does: `가운데를 감싸면 ${BANG.fuse}초 뒤에 터집니다. 터지면 둘레가 아픕니다.`,
    lasso: '지워지지 않고 불이 붙습니다. 살짝 스친 것은 괜찮습니다.',
    weapon: '터지기 전에 지우면 터지지 않습니다.',
  },
  ellipsis: {
    meet: '셋을 한 번에 지우면 경험치가 두 배예요.',
    does: `점 셋이 이어 다닙니다. 남기면 ${ELLIPSIS.regrow}초 뒤 다시 셋이 됩니다.`,
    lasso: `셋을 한 고리에 지우면 경험치가 ${ELLIPSIS.togetherXp}배입니다.`,
    weapon: NORMAL,
  },
  cursive: {
    meet: '내 선을 타고 빠르게 옵니다. 닫으면 함께 맞아요.',
    does: '내 선에 닿으면 선을 타고 빠르게 옵니다.',
    lasso: '선을 타고 있으면 고리를 닫을 때 함께 맞습니다.',
    weapon: NORMAL,
  },
};
