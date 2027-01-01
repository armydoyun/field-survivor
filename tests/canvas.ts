/** 화면 없는 곳에서 render를 돌리는 가짜 캔버스. 실제로 칠한 색만 기억한다. */
export interface Painted {
  colors: Set<string>;
  moves: [number, number][];
}

function fakePen(painted: Painted) {
  const note = (color: unknown) => {
    if (typeof color === 'string') painted.colors.add(color);
  };
  const gradient = { addColorStop: (_at: number, color: string) => note(color) };
  const state: Record<string, unknown> = {};
  const fill = () => note(state.fillStyle);
  const stroke = () => note(state.strokeStyle);
  Object.assign(state, {
    fill,
    fillRect: fill,
    fillText: fill,
    stroke,
    strokeRect: stroke,
    strokeText: stroke,
    measureText: (text: string) => ({ width: text.length * 10 }),
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4),
    }),
    createRadialGradient: () => gradient,
    translate: (x: number, y: number) => painted.moves.push([x, y]),
  });
  return new Proxy(state, { get: (target, key: string) => target[key] ?? (() => {}) });
}

/** 보관하는 경로: 모양만 받고 버린다. */
class FakePath {
  moveTo() {}
  lineTo() {}
  closePath() {}
  rect() {}
}

export function installCanvas(): { canvas: HTMLCanvasElement; painted: Painted } {
  const painted: Painted = { colors: new Set(), moves: [] };
  const make = () => {
    const pen = fakePen(painted);
    return { width: 0, height: 0, style: {}, getContext: () => pen, toDataURL: () => 'data:,' };
  };
  Object.assign(globalThis, { document: { createElement: make }, Path2D: FakePath });
  return { canvas: make() as unknown as HTMLCanvasElement, painted };
}
