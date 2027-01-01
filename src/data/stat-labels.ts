/** 수치의 화면 이름과 단위. 레벨업 카드와 강화 화면이 쓴다. */
import type { ModifierId, StatId } from './schema.ts';

/** 카드와 일시정지 화면에서 수치를 읽는 법. 설명 숫자는 언제나 데이터에서 만든다. */
export interface Label {
  name: string;
  unit: 'number' | 'seconds' | 'degrees' | 'percent';
}

/** 적지 않은 칸은 카드에 보이지 않는다(발사체 속도처럼 고르는 데 필요 없는 값). */
export const STAT_LABELS: Partial<Record<StatId, Label>> = {
  damage: { name: '피해', unit: 'number' },
  interval: { name: '주기', unit: 'seconds' },
  count: { name: '개수', unit: 'number' },
  burst: { name: '연발', unit: 'number' },
  radius: { name: '반경', unit: 'number' },
  pierce: { name: '관통', unit: 'number' },
  bounce: { name: '튕김', unit: 'number' },
  limit: { name: '최대', unit: 'number' },
  duration: { name: '지속', unit: 'seconds' },
  length: { name: '길이', unit: 'number' },
  width: { name: '폭', unit: 'number' },
  stun: { name: '멈칫', unit: 'seconds' },
  arc: { name: '각도', unit: 'degrees' },
  push: { name: '밀침', unit: 'number' },
  rings: { name: '겹', unit: 'number' },
  shards: { name: '파편', unit: 'number' },
  pull: { name: '당기는 반경', unit: 'number' },
  split: { name: '갈라짐', unit: 'number' },
  mark: { name: '표시', unit: 'seconds' },
  dust: { name: '가루', unit: 'seconds' },
  chain: { name: '옮겨 붙기', unit: 'number' },
  snap: { name: '뗄 때 피해', unit: 'number' },
};

export const MODIFIER_LABELS: Record<ModifierId, Label> = {
  damage: { name: '무기 피해', unit: 'percent' },
  interval: { name: '무기 주기', unit: 'percent' },
  area: { name: '범위', unit: 'percent' },
  count: { name: '개수', unit: 'number' },
  speed: { name: '이동', unit: 'percent' },
  maxHp: { name: '최대 체력', unit: 'number' },
  regen: { name: '초당 회복', unit: 'number' },
  magnetRate: { name: '흡수 반경', unit: 'percent' },
  magnetFlat: { name: '흡수 반경', unit: 'number' },
  trail: { name: '올가미 선', unit: 'percent' },
  loopDamage: { name: '올가미 피해', unit: 'percent' },
  gold: { name: '골드', unit: 'percent' },
  rerolls: { name: '새로고침', unit: 'number' },
  inkSlow: { name: '선에 닿은 적의 속도', unit: 'percent' },
  echo: { name: '덧그린 고리의 피해', unit: 'percent' },
  loopCooldown: { name: '올가미 재사용', unit: 'seconds' },
};
