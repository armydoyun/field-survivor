/** 정해진 시각의 일들이 기억하는 것. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다. */
import type { Point } from '../types.ts';

export interface Director {
  /** 쌓인 등장량. 1이 넘을 때마다 하나 나온다. */
  debt: number;
  /** 이 지면의 사건 가운데 다음에 일어날 것의 순번 */
  nextEvent: number;
  /** 다음에 예고할 것의 순번 */
  nextWarn: number;
  /** 예고했고 아직 일어나지 않은 것 */
  plans: Plan[];
}

/** 예고할 때 뽑아 둔 자리. event는 사건의 순번 */
export interface Plan {
  event: number;
  /** 뭉치(포위 · 떼 · 한 줄 · 보스)마다의 자리. 플레이어에게서 본 상대 위치 */
  clusters: Point[][];
}
