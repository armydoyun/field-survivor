/** 설정의 칸과 초기값. */
import type { InkId } from './schema.ts';

/** 설정. 2C가 화면과 저장을 만들고 render · audio가 읽는다. */
export interface Settings {
  /** 처음에는 꺼져 있다(GAME.md 3절). */
  sound: boolean;
  /** 0 ~ 1 */
  volume: number;
  shake: boolean;
  /** 피해 숫자를 띄운다. allNumbers가 꺼져 있으면 정예와 보스에게만 */
  damageNumbers: boolean;
  /** 모든 적에게 띄운다(1.2에서 더한 칸). */
  allNumbers: boolean;
  reducedEffects: boolean;
  /** 내 선의 색. 도장을 모으면 풀린다(data/inks.ts). */
  ink: InkId;
  /** 처음 만난 것의 쪽지와 첫 판 안내(2.3에서 더한 칸) */
  notes: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  sound: false,
  volume: 0.6,
  shake: true,
  damageNumbers: true,
  allNumbers: false,
  reducedEffects: false,
  ink: 'blue',
  notes: true,
};
