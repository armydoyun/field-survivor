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
  /** 때가 됐지만 아직 놓지 못한 낙서 상자의 수. 보스가 살아 있으면 쌓인다. */
  boxesDue: number;
  /** 이 판에서 놓은 낙서 상자의 수 */
  boxed: number;
  /** 때가 됐지만 아직 시작하지 못한 지면 고유 사건 */
  challengesDue: ChallengeKind[];
}

/** 지면 고유 사건: 빈칸 문제 · 박자 맞추기 */
export type ChallengeKind = 'quiz' | 'beat';

/** 감싸야 하는 빈칸 하나. (x, y)는 가운데 */
export interface Blank {
  x: number;
  y: number;
  done: boolean;
}

/** 하고 있는 지면 고유 사건. left는 남은 시간 */
export type Challenge =
  | { kind: 'quiz'; left: number; blanks: Blank[] }
  /** hits는 박에 맞춰 닫은 수 */
  | { kind: 'beat'; left: number; hits: number };

/** 바닥에 놓인 낙서 상자. 올가미로 감싸야 열린다. */
export interface DoodleBox {
  readonly id: number;
  x: number;
  y: number;
  /** 지워지기까지 남은 시간 */
  left: number;
}

/** 예고할 때 뽑아 둔 자리. event는 사건의 순번 */
export interface Plan {
  event: number;
  /** 뭉치(포위 · 떼 · 한 줄 · 보스)마다의 자리. 플레이어에게서 본 상대 위치 */
  clusters: Point[][];
}
