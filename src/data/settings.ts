/** 설정. 2C가 화면과 저장을 만들고 render · audio가 읽는다. */
export interface Settings {
  /** 처음에는 꺼져 있다(GAME.md 3절). */
  sound: boolean;
  /** 0 ~ 1 */
  volume: number;
  shake: boolean;
  damageNumbers: boolean;
  reducedEffects: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  sound: false,
  volume: 0.6,
  shake: true,
  damageNumbers: true,
  reducedEffects: false,
};
