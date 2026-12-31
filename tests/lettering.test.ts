/** 손글씨 글꼴: 큰 글자에 나올 수 있는 글자가 모두 잘라 둔 글꼴에 있는가. 없으면 tools/font.mjs에 더해 다시 받는다. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { brotliDecompressSync } from 'node:zlib';
import { BOSSES } from '../src/data/bosses.ts';
import { CHARACTERS } from '../src/data/characters.ts';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { createEffects } from '../src/render/effects.ts';
import { HAND_SIZE } from '../src/render/float-text.ts';
import { choiceScreen } from '../src/ui/screens/choice.ts';
import { discardScreen } from '../src/ui/screens/discard.ts';
import { pauseScreen } from '../src/ui/screens/pause.ts';
import { resultScreen } from '../src/ui/screens/result.ts';
import { selectScreen } from '../src/ui/screens/select.ts';
import { settingsScreen } from '../src/ui/screens/settings.ts';
import { stampsScreen } from '../src/ui/screens/stamps.ts';
import { titleScreen } from '../src/ui/screens/title.ts';
import { upgradeScreen } from '../src/ui/screens/upgrade.ts';
import type { Art, ScreenData, Settlement, UiActions } from '../src/ui/view.ts';
import { loopEvents } from '../tools/look/state.ts';
import { wrapEvent } from '../tools/look/effect-sheets.ts';
import { memoryStorage, openTab } from './browser.ts';
import { emptyRun } from './helpers.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));

/** woff2에서 글자표(cmap)만 꺼낸다. 압축을 풀면 표가 차례대로 이어져 있다. */
function cmapOf(file: Buffer): Buffer {
  let at = 48;
  const length = () => {
    let value = 0;
    for (;;) {
      const byte = file[at++];
      value = value * 128 + (byte & 127);
      if (byte < 128) return value;
    }
  };
  let [start, found, size] = [0, -1, 0];
  for (let table = 0; table < file.readUInt16BE(12); table += 1) {
    const flags = file[at++];
    const tag = flags & 63;
    if (tag === 63) at += 4;
    const plain = length();
    // glyf(10) · loca(11)은 3이, 나머지는 0이 '바꾸지 않음'이다.
    const kept = tag === 10 || tag === 11 ? flags >> 6 === 3 : flags >> 6 === 0;
    const stored = kept ? plain : length();
    if (tag === 0) [found, size] = [start, stored];
    start += stored;
  }
  const data = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20)));
  assert.ok(found >= 0, 'cmap이 없다');
  return data.subarray(found, found + size);
}

/** 글꼴에 있는 글자의 번호 */
function lettersIn(path: string): Set<number> {
  const cmap = cmapOf(read(path));
  const codes = new Set<number>();
  for (let index = 0; index < cmap.readUInt16BE(2); index += 1) {
    const table = cmap.subarray(cmap.readUInt32BE(4 + index * 8 + 4));
    if (table.readUInt16BE(0) !== 4) continue;
    const segments = table.readUInt16BE(6) / 2;
    for (let part = 0; part < segments; part += 1) {
      const end = table.readUInt16BE(14 + part * 2);
      const start = table.readUInt16BE(16 + (segments + part) * 2);
      for (let code = start; code <= end && code < 0xffff; code += 1) codes.add(code);
    }
  }
  return codes;
}

interface Fake {
  tag: string;
  className: string;
  children: (Fake | string)[];
}

/** 요소의 이름과 글만 기억하는 가짜 문서 */
function installDocument(): void {
  const createElement = (tag: string) => {
    const children: (Fake | string)[] = [];
    return {
      tag,
      className: '',
      children,
      style: { setProperty() {} },
      dataset: {},
      classList: { add() {}, toggle() {} },
      append: (...items: (Fake | string)[]) => children.push(...items),
      setAttribute() {},
      addEventListener() {},
    };
  };
  Object.assign(globalThis, { document: { createElement } });
}

const textOf = (item: Fake | string): string =>
  typeof item === 'string' ? item : item.children.map(textOf).join('');

/** 손글씨로 쓰는 요소(ui/lettering.css)의 글 */
function handwritten(item: Fake | string): string[] {
  if (typeof item === 'string') return [];
  if (['h1', 'h2'].includes(item.tag) || item.className === 'lead') return [textOf(item)];
  return item.children.flatMap(handwritten);
}

const OUTCOMES: Settlement['outcome'][] = ['won', 'dead', 'quit'];

/** 모든 화면의 큰 글자 */
function headings(): string[] {
  const { latest } = openTab(memoryStorage().storage);
  installDocument();
  const empty = () => document.createElement('i');
  const art = { icon: empty, title: empty } as unknown as Art;
  const actions = {} as UiActions;
  const saved = { time: 65, level: 3, stage: '모눈', character: '서기', tier: 0, gold: 10 };
  const data: ScreenData = { ...latest(), saved };
  const state = emptyRun();
  const none = { unlocked: [], stamps: [], stages: [], inks: [] };
  const base = { earned: 0, tier: 0, openedTier: null, ...none };
  const screens = [
    titleScreen(data, actions, art),
    discardScreen(data, actions),
    selectScreen(data, actions),
    upgradeScreen(data, actions),
    settingsScreen(data, actions),
    stampsScreen(data, actions),
    choiceScreen(state, data, actions, art.icon),
    pauseScreen(state, data, actions),
    ...OUTCOMES.map((outcome) =>
      resultScreen(state, { ...data, settlement: { ...base, outcome } }, actions),
    ),
  ];
  const texts = screens.map((screen) => handwritten(screen as unknown as Fake));
  for (const list of texts) assert.ok(list.length > 0, '화면 이름이 없다');
  return texts.flat();
}

/** 전장에 떠오르는 큰 글자 */
function labels(): string[] {
  const state = emptyRun();
  const fx = createEffects();
  const loop = loopEvents([], 100).map((event) =>
    event.type === 'loop' ? { ...event, kills: 12 } : event,
  );
  const echo = loop.flatMap((event) =>
    event.type === 'loop'
      ? [{ type: 'echo' as const, points: event.points, kills: 5, hits: 0 }]
      : [],
  );
  const wraps = (['unfold', 'wipe', 'jam', 'halt'] as const).map((wrap) =>
    wrapEvent(wrap, 0, 0, 40),
  );
  consumeEvents(fx, [...loop, ...echo, ...wraps], state, DEFAULT_SETTINGS);
  const large = fx.labels.filter(({ size }) => size >= HAND_SIZE);
  assert.equal(large.length, 6);
  return large.map(({ text }) => text);
}

test('큰 글자에 나올 수 있는 글자가 모두 손글씨 글꼴에 있다', () => {
  const known = lettersIn('assets/fonts/gaegu.woff2');
  const names = [...BOSSES, ...CHARACTERS].map(({ name }) => name);
  for (const text of [...labels(), ...headings(), ...names, '0123456789']) {
    const missing = [...text].filter((letter) => !known.has(letter.codePointAt(0) ?? 0));
    assert.deepEqual(missing, [], text);
  }
  // 이 시험이 아무 글자나 있다고 하지 않는가
  assert.ok(!known.has('뷁'.codePointAt(0) ?? 0));
});

test('배포 파일은 글꼴과 고지를 함께 담고 바깥 주소를 부르지 않는다', async () => {
  // @ts-expect-error 빌드 도구에는 타입이 없다.
  const { letteringCss } = await import('../tools/font-face.mjs');
  const css: string = await letteringCss();
  assert.ok(css.includes(read('assets/fonts/OFL.txt').toString().trim()));
  assert.match(css, /url\(data:font\/woff2;base64,/);
  assert.equal(css.match(/url\(/g)?.length, 1);
});
