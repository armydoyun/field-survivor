/** 무기 표의 모양과 무기 수치의 칸. */
import type { Branch, WeaponId } from './ids.ts';

/** 무기 수치. 무기마다 쓰는 칸만 채우고 나머지는 0이다. */
export interface WeaponStats {
  /** 한 번 맞을 때의 피해 */
  damage: number;
  /** 다음 발동까지(초) */
  interval: number;
  /** 발사체 · 휘두르기 · 바늘 수 */
  count: number;
  /** 한 번 발동할 때의 연발 수 */
  burst: number;
  /** 적을 찾거나 발사체가 날아가는 거리 */
  range: number;
  /** 원형 범위의 반지름 */
  radius: number;
  /** 부채꼴 각도(도) */
  arc: number;
  /** 발사체 속도(px/s) 또는 회전 속도(rad/s) */
  speed: number;
  /** 첫 적을 맞힌 뒤 더 뚫는 수 */
  pierce: number;
  /** 튕기는 횟수 */
  bounce: number;
  /** 동시에 놓아 둘 수 있는 수 */
  limit: number;
  /** 범위가 남아 있는 시간(초) */
  duration: number;
  /** 지속 범위가 피해를 주는 간격(초) */
  tick: number;
  /** 띠의 길이와 폭 */
  length: number;
  width: number;
  /** 멈칫하는 시간(초) */
  stun: number;
  /** 밀어내는 거리(px) */
  push: number;
  /** 컴퍼스 바늘이 도는 겹 수 */
  rings: number;
  /** 압정이 터질 때 흩어지는 파편 수 */
  shards: number;
  /** 적을 끌어모으는 반경 */
  pull: number;
  /** 고무줄이 튕길 때 갈라지는 단계 수 */
  split: number;
  /** 형광펜이 남기는 '표시' 시간(초) */
  mark: number;
  /** 문지른 자리에 가루가 남는 시간(초) */
  dust: number;
  /** 붙은 적에게서 옮겨 붙는 단계 수 */
  chain: number;
  /** 테이프가 떼어질 때 붙었던 적에게 주는 피해 */
  snap: number;
}

export type StatId = keyof WeaponStats;

export interface EvolutionData {
  name: string;
  text: string;
  /** Lv5 수치 위에 덮어쓴다. */
  stats: Partial<WeaponStats>;
  /** 도구가 더하지 못하는 칸(하나로 합친 완성형의 개수) */
  locks?: readonly StatId[];
}

export interface WeaponData {
  id: WeaponId;
  name: string;
  text: string;
  /** levels[0]이 Lv1. 다음 칸부터는 바뀌는 값만 적는다. */
  levels: readonly Partial<WeaponStats>[];
  /** '범위'(돋보기 · 제도사)가 곱해지는 칸 */
  areaStats: readonly StatId[];
  /** '개수'(먹지)가 더해지는 칸 */
  countStats: readonly StatId[];
  evolutions?: Record<Branch, EvolutionData>;
}
