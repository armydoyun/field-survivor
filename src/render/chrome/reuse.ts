/** 같은 그림은 다시 긋지 않고 옮겨 찍는다. 설정을 바꿔 화면을 다시 만들 때 버벅이지 않게 한다. */

import { VIEW } from '../../data/rules.ts';

/**
 * 들고 있는 그림의 픽셀 합 상한: 논리 화면 넓이의 이만큼 × 배율². 그림의 픽셀이 배율²로 늘어서다.
 * 도장첩(2.9배) · 설정(0.9배) · 영구 강화(1.2배)와 제목들을 돌아도 남아 있어야 한다.
 * 돌아가며 보는 것이 상한을 넘으면 오래된 것부터 밀려 하나도 못 쓴다.
 * 가득 차면 RGBA로 배율 1에서 22MB, 2에서 88MB, 3(4K)에서 199MB. 실제로 그린 만큼만 든다.
 * 휴대폰은 배율이 1.5를 넘지 않아(app/touch-device.ts) 50MB까지다.
 */
const SCREENS = 6;

export function createReuse() {
  let limit = VIEW.width * VIEW.height * SCREENS;
  /** 넓이는 담을 때의 것이다. 캔버스는 나중에 크기가 바뀔 수 있다. */
  const kept = new Map<string, { canvas: HTMLCanvasElement; area: number }>();
  /** 캔버스에는 그림 한 장만 있으므로 키도 하나다. */
  const keys = new Map<HTMLCanvasElement, string>();
  let pixels = 0;
  const drop = (key: string) => {
    const old = kept.get(key);
    if (!old) return;
    pixels -= old.area;
    kept.delete(key);
    keys.delete(old.canvas);
  };
  /** 그 캔버스에 다른 것을 그리면 들고 있던 그림은 없어진다. */
  const forget = (canvas: HTMLCanvasElement) => {
    const key = keys.get(canvas);
    if (key !== undefined) drop(key);
  };
  return {
    find: (key: string): HTMLCanvasElement | undefined => kept.get(key)?.canvas,
    forget,
    /** 방금 그린 캔버스를 들고 있는다. 넘치면 오래된 것부터 버린다. */
    keep(key: string, canvas: HTMLCanvasElement): void {
      forget(canvas);
      drop(key);
      const area = canvas.width * canvas.height;
      kept.set(key, { canvas, area });
      keys.set(canvas, key);
      pixels += area;
      for (const oldest of kept.keys()) {
        if (pixels <= limit) break;
        drop(oldest);
      }
    },
    /** 배율이 바뀌면 들고 있던 것을 버리고 상한을 새로 잡는다. */
    rescale(scale: number): void {
      limit = VIEW.width * VIEW.height * SCREENS * scale * scale;
      kept.clear();
      keys.clear();
      pixels = 0;
    },
  };
}
