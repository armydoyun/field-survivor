/** 도장과 선 색 표의 모양. */
import type { InkId, StampId } from './ids.ts';

export interface StampData {
  id: StampId;
  name: string;
  /** 화면에 보이는 조건. 숫자는 goal에서 만든다. */
  text: string;
  /** 판정에 쓰는 수(마리 · 번 · 개 · 초 · 단계) */
  goal: number;
}

export interface InkData {
  id: InkId;
  name: string;
  /** #rrggbb. 옅은 색은 render가 섞어 만든다. */
  color: string;
  /** 도장이 이만큼 모이면 풀린다. */
  stamps: number;
}
