/** 화면에 입히는 펜 그림: 테 · 초점 · 표시 · 종이 결. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rimPoints } from '../src/render/chrome/frame.ts';
import { createChrome } from '../src/render/chrome/index.ts';
import type { Shape } from '../src/render/chrome/index.ts';
import { COLOR } from '../src/render/palette.ts';
import { installCanvas } from './canvas.ts';

const LINE = { out: 5.5, width: 2.7, alpha: 1, wobble: 0.7, from: 0.02, length: 1.03 };
/** 버튼 · 카드 · 긴 줄 · 아주 작은 것 */
const SIZES = [
  [150, 48],
  [290, 250],
  [860, 92],
  [14, 9],
];

test('초점은 크기가 달라도 네 변에서 같은 간격으로 떨어진다', () => {
  for (const [width, height] of SIZES) {
    for (let seed = 0; seed < 12; seed += 1) {
      const points = rimPoints(width, height, { ...LINE, seed });
      const xs = points.map(({ x }) => x);
      const ys = points.map(({ y }) => y);
      const gaps = [
        -Math.min(...xs),
        -Math.min(...ys),
        Math.max(...xs) - width,
        Math.max(...ys) - height,
      ];
      for (const gap of gaps) assert.ok(Math.abs(gap - LINE.out) <= 1.1, `${width}: ${gaps}`);
    }
  }
});

test('테는 요소의 가장자리를 따라가고 안쪽 글로 들어오지 않는다', () => {
  for (const { x, y } of rimPoints(290, 250, { ...LINE, out: 0, seed: 3 })) {
    const inside = Math.min(x, y, 290 - x, 250 - y);
    assert.ok(inside < 5 && inside > -2, `${x} ${y}`);
  }
});

test('그림은 배율만큼 촘촘하고 언제나 요소의 한가운데에 놓인다', () => {
  installCanvas();
  const chrome = createChrome();
  const shapes: Shape[] = ['frame', 'filled', 'bold', 'faint', 'focus', 'ring', 'dot', 'bar'];
  for (const shape of shapes) {
    const canvas = document.createElement('canvas');
    chrome.resize(1);
    chrome.draw(canvas, { shape, width: 100, height: 40, color: COLOR.ink, seed: 1 });
    for (const scale of [1, 2]) {
      chrome.resize(scale);
      const [width, left] = [parseFloat(canvas.style.width), parseFloat(canvas.style.left)];
      const [height, top] = [parseFloat(canvas.style.height), parseFloat(canvas.style.top)];
      assert.equal(canvas.width, width * scale);
      assert.equal(left + width / 2, 50);
      assert.equal(top + height / 2, 20);
    }
  }
});

test('ui가 아는 모양과 render가 그리는 모양이 같다', () => {
  const names = (path: string) => {
    const text = readFileSync(new URL(path, import.meta.url), 'utf8');
    return /type (?:Pen)?Shape = ([^;]+);/.exec(text)?.[1].replace(/\s+/g, ' ');
  };
  assert.ok(names('../src/ui/view.ts'));
  assert.equal(names('../src/ui/view.ts'), names('../src/render/chrome/index.ts'));
});
