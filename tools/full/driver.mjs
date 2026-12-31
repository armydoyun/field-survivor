/** 통합 점검의 손과 눈: 페이지를 열고, 누르고, 읽고, 확인한다. */
import { takeClock } from './clock.mjs';

const SMALL = { width: 1366, height: 768 };
const WIDE = { width: 1920, height: 1080 };

export async function createDriver(browser, shots) {
  const page = await browser.newPage({ viewport: SMALL });
  const errors = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.addInitScript(takeClock);
  let failed = 0;

  const driver = {
    page,
    errors,
    failed: () => failed,
    check(name, passed, detail = '') {
      if (!passed) failed += 1;
      console.log(`${passed ? '통과' : '실패'}  ${name}${detail ? ` (${detail})` : ''}`);
    },
    frames: (count) =>
      page.evaluate((n) => {
        for (let index = 0; index < n; index += 1) window.drive.frame();
      }, count),
    /** 나타나는 움직임은 끝난 모습으로 찍는다. */
    shoot: (name) => page.screenshot({ path: `${shots}/${name}.png`, animations: 'disabled' }),
    /** 메뉴와 카드는 큰 창에서도 본다. */
    async shootBoth(name) {
      await driver.shoot(name);
      await driver.whole(name);
      await page.setViewportSize(WIDE);
      await driver.frames(2);
      await driver.shoot(`${name}-1080`);
      await driver.whole(name);
      await page.setViewportSize(SMALL);
      await driver.frames(2);
    },
    /** 화면의 요소가 창을 벗어나면 실패다. 펜 그림의 빈 둘레는 빼고, 버튼은 초점 선(7px)까지 본다. */
    async whole(name) {
      const cut = await page.evaluate(
        () =>
          [...document.querySelectorAll('.screen, .screen :not(.pen)')].filter((item) => {
            const more = item.tagName === 'BUTTON' ? 6 : -1;
            const { top, left, right, bottom, width } = item.getBoundingClientRect();
            return (
              width > 0 &&
              (top < more ||
                left < more ||
                right > innerWidth - more ||
                bottom > innerHeight - more)
            );
          }).length,
      );
      const { width, height } = page.viewportSize();
      driver.check(
        `${width}×${height}에서 잘리지 않는다: ${name}`,
        cut === 0,
        cut ? `${cut}곳` : '',
      );
    },
    screen: () => page.evaluate(() => window.drive.screen()),
    focused: () => page.evaluate(() => document.activeElement.textContent),
    /** 초점이 있는 줄에서 동그라미를 친 것 */
    circled: () =>
      page.evaluate(
        () => document.activeElement.querySelector('[aria-current]')?.firstChild.textContent ?? '',
      ),
    saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('margin.v1') ?? 'null')),
    async press(...keys) {
      for (const key of keys) {
        await page.keyboard.press(key);
        await driver.frames(2);
      }
    },
    async play(until, stop) {
      const go = () =>
        page.evaluate(([time, when]) => window.drive.play(time, when), [until, stop]);
      while (!(await go()));
      await page.evaluate(() => window.drive.hold([]));
    },
    wrap: (id, find) => page.evaluate(([name, seek]) => window.drive.wrap(name, seek), [id, find]),
    /** 카드가 떠 있으면 골라서 전투로 돌아온다. */
    async settle() {
      for (let count = 0; count < 200 && (await driver.screen()) !== 'play'; count += 1) {
        await driver.press('1');
        await driver.frames(20);
      }
    },
    run: (read) => page.evaluate(`(() => { const run = window.marginRun(); return ${read}; })()`),
    /** 이벤트는 다음 틱에 비워지므로 저장하지 않는다. */
    snapshot: () => driver.run('JSON.stringify({ ...run, events: [] })'),
    async reload() {
      await page.reload();
      await driver.frames(2);
    },
  };
  return driver;
}
