/**
 * 그림 · 소리 점검. 2A가 없어도 모든 모습을 한 번에 스크린숏으로 확인한다.
 *   node tools/look.mjs [스크린숏 폴더=test-results/look]
 *
 * Playwright는 이 저장소의 의존성이 아니다. 설치되어 있는 환경에서만 돌린다.
 */
/* global window, document */
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { letteringCss } from './font-face.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] ?? 'test-results/look');
await mkdir(out, { recursive: true });

const { outputFiles } = await build({
  entryPoints: ['tools/look/main.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
});
const page0 = join(out, 'look.html');
await writeFile(
  page0,
  `<!doctype html><meta charset="utf-8"><style>${await letteringCss()} body{margin:0}canvas{display:block}</style><body><script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('console', (message) => {
  if (['error', 'warning'].includes(message.type())) errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(String(error)));
await page.goto(pathToFileURL(page0).href);
// 라인 보일의 석 벌을 모두 불러야 어느 장에서도 손글씨다.
await page.evaluate(() =>
  Promise.all([0, 1, 2].map((face) => document.fonts.load(`700 40px 'Yeobaek Pen ${face}'`, '가'))),
);

for (const name of await page.evaluate(() => window.look.names)) {
  await page.evaluate((sheet) => window.look.show(sheet), name);
  await page.locator('canvas').screenshot({ path: join(out, `${name}.png`) });
}
for (const stage of ['grid', 'staff', 'manuscript']) {
  await page.evaluate((id) => window.look.crowd(1366, 768, id), stage);
  await page.screenshot({ path: join(out, stage === 'grid' ? 'crowd.png' : `crowd-${stage}.png`) });
  const timing = await page.evaluate((id) => window.look.measure(1366, 768, 240, id), stage);
  console.log(`그리기 시간(ms/프레임) ${stage}`, JSON.stringify(timing));
}
console.log('소리 크기(가장 큰 0.1초 RMS ×1000)');
console.table(await page.evaluate(() => window.look.measureSounds()));
console.log(
  errors.length ? `콘솔 오류 ${errors.length}개\n${errors.join('\n')}` : '콘솔 오류 없음',
);
await browser.close();
if (errors.length > 0) process.exitCode = 1;
