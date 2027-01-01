/** 같은 그림은 다시 긋지 않고 옮겨 찍는다. 설정을 바꿔 화면을 다시 만들 때 버벅이지 않게 한다. */

import { VIEW } from '../../data/rules.ts';

/**
 * 들고 있는 그림의 픽셀 합 상한: 논리 화면 넓이의 이만큼 × 배율². 그림의 픽셀이 배율²로 늘어서다.
 * 가장 큰 캐릭터 선택은 한 번에 화면 넓이의 1.25배(캐릭터 셋)이고, 여섯이 되어도 2배가 안 된다.
 * 나머지는 고른 캐릭터 · 지면을 바꿔 가며 생기는 다른 장들의 몫이다.
 * 가득 차면 RGBA로 배율 1에서 15MB, 2에서 59MB, 3(4K)에서 133MB. 실제로 그린 만큼만 든다.
 */
const SCREENS = 4;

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
