/** 제목의 글자: 손글씨에 펜의 결을 입힌다. 장마다 다른 자리의 결을 써서 조금씩 다르다. */
import { roughenCanvas } from '../pen-sprite.ts';
import type { Pen } from '../sketch.ts';
import type { Drawing } from './index.ts';

const BEND = 0.9;
/** 결은 그림 안의 자리로 정해진다. 장마다 글자를 이만큼 옮겨 구운 뒤 제자리에 찍는다(px). */
const SHIFT = 7;

export function paintLettering(pen: Pen, drawing: Drawing, scale: number): void {
  const { width, height, color, lettering, frame = 0 } = drawing;
  if (!lettering) return;
  const size = Math.max(width, height) + SHIFT * 6;
  const image = document.createElement('canvas');
  image.width = Math.ceil(size * scale);
  image.height = image.width;
  const brush = image.getContext('2d', { willReadFrequently: true });
  if (!brush) return;
  const middle = image.width / scale / 2;
  const shift = (frame - 1) * SHIFT;
  brush.setTransform(scale, 0, 0, scale, 0, 0);
  brush.translate(middle + shift, middle + shift);
  brush.font = lettering.font;
  brush.fillStyle = color;
  brush.textBaseline = 'middle';
  const letters = [...lettering.text];
  const widths = letters.map((letter) => brush.measureText(letter).width);
  const gaps = lettering.spacing * (letters.length - 1);
  let x = -(widths.reduce((sum, wide) => sum + wide, 0) + gaps) / 2;
  letters.forEach((letter, index) => {
    brush.fillText(letter, x, 0);
    x += widths[index] + lettering.spacing;
  });
  roughenCanvas(brush, { scale, bend: BEND });
  const [left, top] = [width / 2 - middle - shift, height / 2 - middle - shift];
  pen.drawImage(image, left, top, image.width / scale, image.height / scale);
}
