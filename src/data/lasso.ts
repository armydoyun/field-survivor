/** 올가미 레벨: 레벨마다의 조이는 거리 · 선 길이와 완성 둘. */
import type { LoopForm } from './schema/ids.ts';

export const LASSO = {
  /** Lv1(처음)부터 완성 전까지. pull은 조이는 거리(px), trail은 선 길이에 더하는 비율(도구와 더해진다) */
  levels: [
    { pull: 15, trail: 0 },
    { pull: 15, trail: 0.05 },
    { pull: 30, trail: 0.05 },
    { pull: 30, trail: 0.1 },
  ],
} as const;

/** 마지막 레벨은 두 갈래 가운데 하나를 고르는 완성이다. 선 길이는 그 앞 레벨 그대로다. */
export const LASSO_MAX = LASSO.levels.length + 1;

export const LOOP_FORMS = {
  swirl: {
    name: '소용돌이',
    text: '바닥의 경험치까지 고리 안으로 끌려온다.',
    pull: 70,
  },
  splash: {
    name: '잉크 튐',
    text: '지운 적마다 얼룩이 튀어 옆의 적을 해친다.',
    /** 튄 얼룩의 피해: 올가미 피해에 대한 비율. 튄 것은 다시 튀지 않고 보스에게는 닿지 않는다. */
    rate: 0.4,
    /** 지워진 자리에서 적의 몸까지 이만큼 안이면 맞는다(px). */
    radius: 50,
  },
} as const satisfies Record<LoopForm, object>;

export const LOOP_FORM_IDS = Object.keys(LOOP_FORMS) as LoopForm[];
