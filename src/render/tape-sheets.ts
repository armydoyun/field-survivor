/** 다 붙은 테이프를 구워 두는 곳. 획이 많아 매 프레임 긋지 않고, 길이 · 너비 · 종류 · 장마다 한 번 긋는다. */
import type { Pen } from './sketch.ts';

/** 들고 있는 그림의 수. 넘으면 가장 오래 안 쓴 것부터 버린다. */
const LIMIT = 36;
/** 뜯긴 끝과 보풀이 띠 밖으로 나가는 폭(px) */
const PAD = 8;

const sheets = new Map<string, HTMLCanvasElement>();

export interface TapeSheet {
  key: string;
  length: number;
  width: number;
  /** 화면 배율 */
  scale: number;
  /** (0, 0)에서 오른쪽으로 누운 테이프를 긋는다. */
  paint(pen: Pen): void;
}

function bake({ length, width, scale, paint }: TapeSheet): HTMLCanvasElement | null {
  const image = document.createElement('canvas');
  image.width = Math.ceil((length + PAD * 2) * scale);
  image.height = Math.ceil((width + PAD * 2) * scale);
  const brush = image.getContext('2d');
  if (!brush) return null;
  brush.setTransform(scale, 0, 0, scale, PAD * scale, image.height / 2);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  paint(brush);
  return image;
}

/** 지금의 변환(자리 · 기울기 · 옅기)을 따라 구운 테이프를 찍는다. */
export function stampTape(pen: Pen, tape: TapeSheet): void {
  const key = `${tape.key}:${tape.length}:${tape.width}:${tape.scale}`;
  let image = sheets.get(key);
  if (image) sheets.delete(key);
  else {
    const baked = bake(tape);
    if (!baked) return;
    image = baked;
  }
  // 방금 쓴 것을 맨 뒤로 옮긴다.
  sheets.set(key, image);
  if (sheets.size > LIMIT) sheets.delete(sheets.keys().next().value as string);
  const [wide, tall] = [image.width / tape.scale, image.height / tape.scale];
  pen.drawImage(image, -PAD, -tall / 2, wide, tall);
}
