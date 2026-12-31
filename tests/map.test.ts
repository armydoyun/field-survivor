/** CLAUDE.md의 코드 지도가 낡지 않았는가, 파일마다 맨 위 설명이 있는가. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GUIDE = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');

function sources(): string[] {
  return readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
    .map((path) => `src/${path.replaceAll('\\', '/')}`)
    .filter((path) => /\.\w+$/.test(path));
}

/** 지도에 적힌 파일. '### `폴더/`' 아래의 이름은 그 폴더 기준이다. */
function mapped(): string[] {
  const map = GUIDE.split('## 코드 지도')[1].split('\n## ')[0];
  return map.split('\n### ').flatMap((section) => {
    const folder = /^`(src\/[^`]*)`/.exec(section)?.[1];
    if (!folder) return [];
    const names = [...section.matchAll(/`([\w./-]+\.(?:ts|css|html))`/g)];
    return names.map(([, name]) => folder + name);
  });
}

test('src의 모든 파일이 코드 지도에 한 번씩 있고, 지도의 파일은 모두 실제로 있다', () => {
  assert.deepEqual(mapped().sort(), sources().sort());
});

test('CLAUDE.md에 적힌 경로가 모두 실제로 있다', () => {
  const paths = [...GUIDE.matchAll(/`((?:src|tests|tools|docs)\/[\w./-]*)`/g)];
  assert.ok(paths.length > 0);
  for (const [, path] of paths) assert.ok(existsSync(join(ROOT, path)), path);
});

test('모든 파일의 맨 위에 무엇을 하는 파일인지 적혀 있다', () => {
  for (const path of sources().filter((name) => !name.endsWith('.html'))) {
    const text = readFileSync(join(ROOT, path), 'utf8');
    // 첫 선언에 붙은 주석은 파일의 설명이 아니다.
    const pattern = path.endsWith('.css')
      ? /^\/\* .+ \*\/\n/
      : /^\/\*\*(?:(?!\*\/)[^])+\*\/\n(?:\n|import |export (?:type )?[{*])/;
    assert.match(text.slice(0, 1500), pattern, path);
  }
});
