/** 화면에 입히는 펜 그림: 테 · 초점 · 표시 · 종이 결. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { rimPoints } from '../src/render/chrome/frame.ts';
import { createChrome } from '../src/render/chrome/index.ts';
import type { Shape } from '../src/render/chrome/index.ts';
import { createReuse } from '../src/render/chrome/reuse.ts';
import { VIEW } from '../src/data/rules.ts';
import { COLOR } from '../src/render/palette.ts';
import { createGauge } from '../src/ui/gauge.ts';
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
  const boxes: Shape[] = ['frame', 'filled', 'bold', 'faint', 'focus', 'ring', 'dot', 'bar'];
  const shapes: Shape[] = [...boxes, 'stamp', 'blank', 'gauge', 'hatch'];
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
    return /type (?:Pen)?Shape =([^;]+);/.exec(text)?.[1].match(/'\w+'/g)?.join();
  };
  assert.ok(names('../src/ui/view.ts'));
  assert.equal(names('../src/ui/view.ts'), names('../src/render/chrome/index.ts'));
});

test('띠는 값만큼만 보인다. 0과 100%에서도 정확하고 넘치지 않는다', () => {
  interface Fake {
    style: { clipPath?: string };
    children: Fake[];
  }
  const createElement = () => {
    const children: Fake[] = [];
    const append = (...items: Fake[]) => children.push(...items);
    return { style: {}, children, append, setAttribute() {} };
  };
  Object.assign(globalThis, { document: { createElement } });
  const gauge = createGauge('xp');
  const { style } = (gauge.root as unknown as Fake).children[0];
  for (const [ratio, hidden] of [
    [0, 100],
    [0.374, 62.6],
    [1, 0],
    [1.4, 0],
    [-1, 100],
  ]) {
    gauge.set(ratio);
    const cut = /^inset\(0 ([\d.]+)% 0 0\)$/.exec(style.clipPath ?? '')?.[1];
    assert.equal(Number(cut), hidden, `${ratio}`);
  }
});

test('화면을 다시 만들어도 같은 테는 긋지 않고 옮겨 찍는다. 캐릭터 선택 여섯 장이 다 든다', () => {
  const { painted } = installCanvas();
  const chrome = createChrome();
  // 배율 3(4K)에서 화면 넓이 두 배쯤의 그림: 큰 테 60장
  const screen = () => {
    painted.colors.clear();
    for (let seed = 0; seed < 60; seed += 1) {
      const canvas = document.createElement('canvas');
      chrome.draw(canvas, { shape: 'frame', width: 200, height: 130, color: COLOR.ink, seed });
    }
    return painted.colors.size;
  };
  chrome.resize(3);
  assert.ok(screen() > 0);
  assert.equal(screen(), 0);
  painted.colors.clear();
  chrome.resize(1);
  assert.ok(painted.colors.size > 0, '배율이 바뀌면 버리고 다시 긋는다');
});

test('제목의 글자도 옮겨 찍는다. 글 · 글꼴이 다르거나 글꼴이 아직 안 왔으면 새로 긋는다', () => {
  const { painted } = installCanvas();
  const chrome = createChrome();
  const fonts = { ready: false, check: () => fonts.ready };
  Object.assign(document, { fonts });
  /** 제목 하나를 새 캔버스에 입히며 칠한 색의 수 */
  const inked = (text: string, font: string, seed = 1) => {
    painted.colors.clear();
    const lettering = { text, font, spacing: 0 };
    const size = { width: 200, height: 40, color: COLOR.ink };
    chrome.draw(document.createElement('canvas'), { ...size, shape: 'title', seed, lettering });
    return painted.colors.size;
  };
  assert.ok(inked('설정', '44px A') > 0);
  assert.ok(inked('설정', '44px A') > 0, '예비 글꼴로 그은 것은 남기지 않는다');
  fonts.ready = true;
  assert.ok(inked('설정', '44px A') > 0);
  assert.equal(inked('설정', '44px A', 7), 0, '자리가 달라도 같은 글이면 옮겨 찍는다');
  assert.ok(inked('도장첩', '44px A') > 0);
  assert.ok(inked('설정', '44px B') > 0);
});

test('크기가 바뀐 캔버스의 옛 그림은 찾지 않고, 넓이의 합은 담을 때의 것으로 뺀다', () => {
  const { painted } = installCanvas();
  const chrome = createChrome();
  const frame = { shape: 'frame', height: 40, color: COLOR.ink, seed: 1 } as const;
  const first = document.createElement('canvas');
  chrome.draw(first, { ...frame, width: 100 });
  chrome.draw(first, { ...frame, width: 200 });
  painted.colors.clear();
  chrome.draw(document.createElement('canvas'), { ...frame, width: 100 });
  assert.ok(painted.colors.size > 0, '넓어진 테를 좁은 자리에 찍지 않고 새로 긋는다');

  const reuse = createReuse();
  // 상한(화면 넓이의 6배)의 절반을 조금 넘는 그림
  const big = { width: VIEW.width, height: VIEW.height * 3.6 } as HTMLCanvasElement;
  reuse.keep('a', big);
  Object.assign(big, { width: 10, height: 10 });
  reuse.keep('b', big);
  assert.equal(reuse.find('a'), undefined);
  reuse.keep('c', { width: VIEW.width, height: VIEW.height * 3.6 } as HTMLCanvasElement);
  assert.equal(reuse.find('b'), big, '줄어든 만큼 빼면 넘치지 않는다');
});
