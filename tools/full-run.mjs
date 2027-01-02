/**
 * 통합 점검. 빌드한 한 파일을 브라우저에서 file://로 열고 처음부터 끝까지 돌린다.
 *   npm run full -- [스크린숏 폴더=test-results/full] [chromium|firefox|webkit]
 *
 * 첫 판(tools/full/first-run.mjs) → 마우스 이동(pointer.mjs) → 가진 것(owned.mjs) → 완성형 20개(evolutions.mjs) → 덧칠한 판(coat-run.mjs) → 오선지(staff-run.mjs) → 원고지(manuscript-run.mjs) → 휴대폰(phone.mjs).
 * 브라우저의 시계를 빨리 돌려 15분을 1분 안에 본다. 끝까지 가는지를 보는 것이므로 판에서는 죽지 않게 한다.
 * 균형은 tools/sim-run.ts로 본다.
 */
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { coatRun } from './full/coat-run.mjs';
import { createDriver } from './full/driver.mjs';
import { evolutions } from './full/evolutions.mjs';
import { firstRun } from './full/first-run.mjs';
import { manuscriptRun } from './full/manuscript-run.mjs';
import { ownedChecks } from './full/owned.mjs';
import { phone } from './full/phone.mjs';
import { pointerMoves } from './full/pointer.mjs';
import { staffRun } from './full/staff-run.mjs';

const browsers = createRequire(import.meta.url)('playwright');
const shots = resolve(process.argv[2] ?? 'test-results/full');
await mkdir(shots, { recursive: true });

const browser = await browsers[process.argv[3] ?? 'chromium'].launch();
const driver = await createDriver(browser, shots);
const url = pathToFileURL(resolve('deploy/index.html')).href;
await driver.page.goto(`${url}#debug`);
await driver.frames(2);

await firstRun(driver);
await pointerMoves(driver);
await ownedChecks(driver);
await evolutions(driver);
await coatRun(driver);
await staffRun(driver);
await manuscriptRun(driver);
const phones = await Promise.all([
  phone(browser, shots, url, { width: 844, height: 390, density: 3 }),
  phone(browser, shots, url, { width: 667, height: 375, density: 2 }),
]);
const failed = phones.reduce((sum, count) => sum + count, 0);

const { errors } = driver;
driver.check('콘솔 오류 없음', errors.length === 0, errors.slice(0, 5).join(' / '));
await browser.close();
if (driver.failed() + failed > 0) process.exitCode = 1;
