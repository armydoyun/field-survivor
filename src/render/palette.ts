/** GAME.md 12절의 색. 빨강은 언제나 위험이고 내 공격에는 쓰지 않는다. */
export const COLOR = {
  paper: '#f6f3ec',
  paperBright: '#fffdf8',
  grid: '#e6e1d5',
  gridBold: '#d9d3c4',
  ink: '#23303f',
  inkSoft: '#8a93a0',
  mine: '#2f6fed',
  mineSoft: '#a9c4fb',
  danger: '#d64545',
  xp: '#2e9e6b',
} as const;

export const FONT = "'Pretendard', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";

/** 두 #rrggbb 색을 ratio(0 ~ 1)만큼 섞는다. */
export function blend(from: string, to: string, ratio: number): string {
  const part = Math.min(1, Math.max(0, ratio));
  const channel = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) + (channel(to, at) - channel(from, at)) * part),
  );
  return `rgb(${mixed.join(' ')})`;
}
