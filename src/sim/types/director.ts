/** 정해진 시각의 일들이 기억하는 것. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다. */

export interface Director {
  /** 쌓인 등장량. 1이 넘을 때마다 하나 나온다. */
  debt: number;
  /** 이 지면의 사건 가운데 다음에 일어날 것의 순번 */
  nextEvent: number;
}
