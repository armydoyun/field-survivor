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
  const kept = new Map<string, HTMLCanvasElement>();
  let pixels = 0;
  const areaOf = (canvas: HTMLCanvasElement) => canvas.width * canvas.height;
  const drop = (key: string) => {
    const old = kept.get(key);
    if (!old) return;
    pixels -= areaOf(old);
    kept.delete(key);
  };
  return {
    find: (key: string): HTMLCanvasElement | undefined => kept.get(key),
    /** 방금 그린 캔버스를 들고 있는다. 넘치면 오래된 것부터 버린다. */
    keep(key: string, canvas: HTMLCanvasElement): void {
      drop(key);
      kept.set(key, canvas);
      pixels += areaOf(canvas);
      for (const oldest of kept.keys()) {
        if (pixels <= limit) break;
        drop(oldest);
      }
    },
    /** 배율이 바뀌면 들고 있던 것을 버리고 상한을 새로 잡는다. */
    rescale(scale: number): void {
      limit = VIEW.width * VIEW.height * SCREENS * scale * scale;
      kept.clear();
      pixels = 0;
    },
  };
}
