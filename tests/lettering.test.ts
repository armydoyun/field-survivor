/** 글꼴: 게임에 나올 수 있는 글자가 모두 석 벌에 있고 폭이 같은가. 빠진 글자는 tools/font.py를 다시 돌려 담는다. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { brotliDecompressSync } from 'node:zlib';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));

/** woff2의 표 번호 */
const TABLE = { cmap: 0, hhea: 2, hmtx: 3 };

/** woff2에서 표 하나를 꺼낸다. 압축을 풀면 표가 차례대로 이어져 있다. */
function tableOf(file: Buffer, wanted: number): Buffer {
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
    if (tag === wanted) [found, size] = [start, stored];
    start += stored;
  }
  const data = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20)));
  assert.ok(found >= 0, `표 ${wanted}이 없다`);
  return data.subarray(found, found + size);
}

const FONTS = [0, 1, 2].map((frame) => `assets/fonts/yeobaek-pen-${frame}.woff2`);

/** 글꼴에 있는 글자의 번호 */
function lettersIn(path: string): Set<number> {
  const cmap = tableOf(read(path), TABLE.cmap);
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

/** 글자마다의 폭(advance) */
function advancesOf(path: string): number[] {
  const file = read(path);
  const count = tableOf(file, TABLE.hhea).readUInt16BE(34);
  const metrics = tableOf(file, TABLE.hmtx);
  return Array.from({ length: count }, (_, index) => metrics.readUInt16BE(index * 4));
}

/** 게임에 나올 수 있는 글자: src의 글(주석은 뺀다)과 ASCII. tools/font.py와 같은 방법이다. */
function gameLetters(): string[] {
  const found = new Set(Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)));
  found.delete('`');
  const root = new URL('../src/', import.meta.url);
  for (const path of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(ts|html|css)$/.test(path)) continue;
    const text = readFileSync(new URL(path, root), 'utf8')
      .replace(/\/\*.*?\*\/|<!--.*?-->/gs, '')
      .replace(/(^|\s)\/\/.*/g, '$1');
    for (const letter of text) if (letter > '\x7f') found.add(letter);
  }
  return [...found];
}

test('게임에 나올 수 있는 글자가 모두 글꼴 석 벌에 있다', () => {
  const text = gameLetters();
  assert.ok(text.length > 300);
  for (const path of FONTS) {
    const known = lettersIn(path);
    const missing = text.filter((letter) => !known.has(letter.codePointAt(0) ?? 0));
    assert.deepEqual(missing, [], path);
    // 이 시험이 아무 글자나 있다고 하지 않는가
    assert.ok(!known.has('뷁'.codePointAt(0) ?? 0));
  }
});

test('석 벌은 글자 폭이 같고 윤곽만 다르다', () => {
  const [first, ...others] = FONTS.map(advancesOf);
  assert.ok(first.length > 300);
  for (const widths of others) assert.deepEqual(widths, first);
  assert.equal(new Set(FONTS.map((path) => read(path).toString('base64'))).size, 3);
});

test('배포 파일은 글꼴과 고지를 함께 담고 바깥 주소를 부르지 않는다', async () => {
  // @ts-expect-error 빌드 도구에는 타입이 없다.
  const { letteringCss } = await import('../tools/font-face.mjs');
  const css: string = await letteringCss();
  assert.ok(css.includes(read('assets/fonts/OFL.txt').toString().trim()));
  assert.match(css, /url\(data:font\/woff2;base64,/);
  assert.equal(css.match(/url\(/g)?.length, 3);
});
