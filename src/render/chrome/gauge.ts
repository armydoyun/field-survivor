/** 길이로 값을 보이는 띠: 빗금으로 칠한 속과 손으로 그은 테. 값만큼 자르는 것은 화면이 한다. */
import { jitter } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import { strokeRim, whole } from './frame.ts';
import type { Drawing } from './index.ts';

/** 빗금 사이의 간격(px) */
const GAP = 7;

/** 가득 찼을 때의 속. 어디를 잘라도 끝이 분명하게 바탕을 다 칠하고 빗금만 옅게 뺀다. */
export function paintHatch(pen: Pen, { width, height, seed }: Drawing): void {
  pen.beginPath();
  pen.roundRect(0, 0, width, height, 3);
  pen.fill();
  pen.globalCompositeOperation = 'destination-out';
  const lean = height * 0.8;
  for (let x = -lean, index = 0; x < width; index += 1) {
    const roll = seed * 5 + index * 3;
    pen.globalAlpha = 0.3 + 0.12 * jitter(roll);
    pen.lineWidth = 1.7 + 0.6 * jitter(roll + 1);
    pen.beginPath();
    pen.moveTo(x, height + 1);
    pen.lineTo(x + lean + jitter(roll + 2), -1);
    pen.stroke();
    x += GAP + 1.8 * jitter(roll + 0.5);
  }
}

/** 테는 값을 가리지 않게 거의 흔들리지 않는다. */
export function paintGauge(pen: Pen, drawing: Drawing): void {
  strokeRim(pen, drawing, { ...whole(drawing.seed, 1.6, 0.6), alpha: 0.95, wobble: 0.4 });
}
