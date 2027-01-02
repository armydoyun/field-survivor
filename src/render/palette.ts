/** GAME.md 12절의 색. 빨강은 언제나 위험이고 내 공격에는 쓰지 않는다. */

export const COLOR = {
  paper: '#f6f3ec',
  paperBright: '#fffdf8',
  grid: '#e6e1d5',
  gridBold: '#d9d3c4',
  speck: '#ded8c8',
  /** 원고지의 칸: 옅은 연두. 빨강은 위험의 색이라 붉은 원고지는 쓰지 않는다. */
  manuscript: '#cbdab2',
  ink: '#23303f',
  inkSoft: '#8a93a0',
  /** 낙서의 옅은 속칠 */
  inkWash: '#cdd1d8',
  /** 맞은 적의 번쩍임. 선이 하얗게 바랜다. 파랑은 내 것이라 쓰지 않는다. */
  flash: '#b9c3d4',
  mine: '#2f6fed',
  mineSoft: '#a9c4fb',
  mineWash: '#dce7fd',
  danger: '#d64545',
  dangerDark: '#8f2424',
  xp: '#2e9e6b',
  /** 형광펜. 내 것이지만 선과 겹쳐도 읽히는 노랑 */
  highlight: '#ffdc3d',
  /** 누런 종이테이프. 형광펜 · 줄자의 노랑보다 탁하다. */
  tape: '#c49a5c',
  /** 사탕 */
  candy: '#f2b3c3',
  /** 박자 고리. 위험의 빨강 · 내 파랑과 갈린다. */
  beat: '#7a68c8',
  /** 색연필 */
  violet: '#7b5bd6',
  teal: '#17899a',
  /** 교정 표시의 초록 */
  proof: '#2f8f4e',
  /** 자 · 상자의 나무색 */
  wood: '#e9d29a',
  steel: '#b8bfca',
} as const;

/** 글꼴을 못 읽을 때의 예비 */
const FALLBACK = "'Pretendard', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";

/** 캔버스의 글꼴. 화면(ui/lettering.css)이 불러 둔 손글씨 석 벌 가운데 라인 보일의 그 벌이다. */
export const penFont = (frame: number): string => `'Yeobaek Pen ${frame}', ${FALLBACK}`;

/** 두 #rrggbb 색을 ratio(0 ~ 1)만큼 섞는다. */
export function blend(from: string, to: string, ratio: number): string {
  const part = Math.min(1, Math.max(0, ratio));
  const channel = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * part),
  );
  return `rgb(${mixed.join(' ')})`;
}
