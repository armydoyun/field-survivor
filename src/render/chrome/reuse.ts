/** 같은 그림은 다시 긋지 않고 옮겨 찍는다. 설정을 바꿔 화면을 다시 만들 때 버벅이지 않게 한다. */

/** 들고 있는 그림의 픽셀 합 상한. 설정 · 도장첩 한 화면의 석 장이 넉넉히 든다(RGBA로 16MB). */
const PIXEL_LIMIT = 4_000_000;

export function createReuse() {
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
        if (pixels <= PIXEL_LIMIT) break;
        drop(oldest);
      }
    },
    clear(): void {
      kept.clear();
      pixels = 0;
    },
  };
}
