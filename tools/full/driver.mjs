/** 통합 점검의 손과 눈: 페이지를 열고, 누르고, 읽고, 확인한다. */
import { boiling } from './boil.mjs';
import { takeClock } from './clock.mjs';

const SMALL = { width: 1366, height: 768 };
const WIDE = { width: 1920, height: 1080 };

/** options: 휴대폰처럼 다른 창으로 열 때의 Playwright 설정 */
export async function createDriver(browser, shots, options = {}) {
  const page = await browser.newPage({ viewport: SMALL, ...options });
  const errors = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.addInitScript(takeClock);
  let failed = 0;

  const driver = {
    page,
    shots,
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
    async shoot(name) {
      await driver.centered(name);
      await boiling(driver, name);
      await page.screenshot({ path: `${shots}/${name}.png`, animations: 'disabled' });
    },
    /** 펜으로 그은 테 · 칠 · 표시의 한가운데가 요소의 한가운데와 1px 안에서 맞는가 */
    async centered(name) {
      const { count, off } = await page.evaluate(async () => {
        // 그림은 브라우저가 크기를 잰 뒤에 그려진다. 나중에 만든 관찰자가 불리면 앞의 것은 끝났다.
        await new Promise((done) => new ResizeObserver(done).observe(document.body));
        const middle = (item) => {
          const { left, right, top, bottom, width } = item.getBoundingClientRect();
          return { x: (left + right) / 2, y: (top + bottom) / 2, width };
        };
        const pens = [...document.querySelectorAll('.pen')]
          .map((pen) => ({ pen: middle(pen), owner: middle(pen.parentElement) }))
          .filter(({ pen }) => pen.width > 0);
        const gaps = pens.map(({ pen, owner }) =>
          Math.max(Math.abs(pen.x - owner.x), Math.abs(pen.y - owner.y)),
        );
        return { count: pens.length, off: Math.max(0, ...gaps) };
      });
      const { width, height } = page.viewportSize();
      driver.check(
        `${width}×${height}에서 펜 그림이 한가운데다: ${name}`,
        off <= 1,
        `${count}개, 가장 큰 차이 ${off.toFixed(2)}px`,
      );
    },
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
    /** 화면의 요소가 창을 벗어나면 실패다. 안에서 스크롤하는 목록의 줄은 그 목록이 본다. 펜 그림의 빈 둘레는 빼고, 버튼은 초점 선(7px)까지 본다. */
    async whole(name) {
      const cut = await page.evaluate(
        () =>
          [...document.querySelectorAll('.screen, .screen :not(.pen, .book-scroll *)')].filter(
            (item) => {
              const more = item.tagName === 'BUTTON' ? 6 : -1;
              const { top, left, right, bottom, width } = item.getBoundingClientRect();
              return (
                width > 0 &&
                (top < more ||
                  left < more ||
                  right > innerWidth - more ||
                  bottom > innerHeight - more)
              );
            },
          ).length,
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
