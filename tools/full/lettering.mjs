/** 제목 화면에서 손글씨 글꼴과 라인 보일을 점검한다. */
export async function lettering({ page, check, centered }) {
  const loaded = await page.evaluate(() => [...document.fonts].map((font) => font.status).join());
  check('손글씨 글꼴이 파일 안에서 왔다', loaded === 'loaded', loaded);
  const outside = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map(({ name }) => name)
      .filter((name) => !name.startsWith('data:')),
  );
  check('바깥으로 나간 요청이 없다', outside.length === 0, outside.join());

  /** 움직이고 있는 그림의 수와, 한 바퀴 동안 언제나 한 장만 보이는가 */
  const boil = () =>
    page.evaluate(() => {
      const moving = document
        .getAnimations()
        .filter((item) => item.animationName?.startsWith('boil'));
      const layers = [...document.querySelectorAll('.title h1 > .boil')];
      const shown = [];
      for (const time of [10, 210, 410]) {
        for (const item of moving) item.currentTime = time;
        const visible = layers.map((layer) => getComputedStyle(layer).opacity);
        shown.push(visible.indexOf('1') + visible.lastIndexOf('1') === visible.indexOf('1') * 2);
        shown.push(visible.indexOf('1'));
      }
      return { moving: moving.length, shown: shown.join() };
    });
  const usual = await boil();
  check(
    '제목의 글자와 초점의 테만 석 장이 번갈아 보인다',
    usual.moving === 6 && usual.shown === 'true,0,true,1,true,2',
    `${usual.moving}개, ${usual.shown}`,
  );
  /** 장이 바뀌는 순간 앞뒤에서, 석 장 묶음마다 보이는 장이 하나가 아닌 때 */
  const gaps = await page.evaluate(() => {
    const moving = document
      .getAnimations()
      .filter((item) => item.animationName?.startsWith('boil'));
    const groups = new Set(moving.map((item) => item.effect.target.parentElement));
    const wrong = [];
    for (const edge of [200, 400, 600]) {
      for (const offset of [-0.01, -0.002, 0, 0.002, 0.01]) {
        for (const item of moving) item.currentTime = edge + offset;
        for (const group of groups) {
          const layers = [...group.querySelectorAll(':scope > .boil')];
          const count = layers.filter((layer) => getComputedStyle(layer).opacity === '1').length;
          if (count !== 1) wrong.push(`${edge + offset}ms ${count}장`);
        }
      }
    }
    return { groups: groups.size, wrong };
  });
  check(
    '장이 바뀌는 순간에도 정확히 한 장만 보인다',
    gaps.groups === 2 && gaps.wrong.length === 0,
    `${gaps.groups}묶음, ${gaps.wrong.slice(0, 4).join(' / ')}`,
  );
  await page.evaluate(() => document.querySelector('.screen').classList.add('calm'));
  const calm = await boil();
  check('이펙트를 줄이면 첫 장에서 멈춘다', calm.moving === 0 && calm.shown.endsWith('true,0'));
  await page.evaluate(() => document.querySelector('.screen').classList.remove('calm'));
  await page.keyboard.press('F9');
  check('F9로 숨기면 흔들리지 않는다', (await boil()).moving === 0);
  await page.keyboard.press('F9');

  // 글꼴이 늦게 온 것처럼 다른 글꼴로 바꿨다가 되돌린다.
  await page.evaluate(() => {
    for (const item of document.querySelectorAll('h1, .lead')) item.style.fontFamily = 'monospace';
  });
  await centered('글꼴이 아직 없을 때');
  await page.evaluate(() => {
    for (const item of document.querySelectorAll('h1, .lead')) item.style.fontFamily = '';
  });
  await centered('글꼴이 늦게 왔을 때');
}
