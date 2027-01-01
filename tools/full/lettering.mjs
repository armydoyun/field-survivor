/** 제목 화면에서 손글씨 글꼴과 라인 보일을 점검한다. */
export async function lettering({ page, check, centered }) {
  const loaded = await page.evaluate(() => [...document.fonts].map((font) => font.status).join());
  check('손글씨 석 벌이 파일 안에서 왔다', loaded === 'loaded,loaded,loaded', loaded);
  const outside = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map(({ name }) => name)
      .filter((name) => !name.startsWith('data:')),
  );
  check('바깥으로 나간 요청이 없다', outside.length === 0, outside.join());

  /** 1초 남짓 동안 지나간 장들 */
  const beats = () =>
    page.evaluate(async () => {
      const stage = document.getElementById('stage');
      const seen = [stage.dataset.boil];
      const watch = new MutationObserver(() => seen.push(stage.dataset.boil));
      watch.observe(stage, { attributeFilter: ['data-boil'] });
      await new Promise((done) => setTimeout(done, 1100));
      watch.disconnect();
      return seen.join('');
    });
  const usual = await beats();
  check(
    '화면의 라인 보일은 1초에 5번쯤 석 장을 차례로 돈다',
    /^[012]{4,7}$/.test(usual) && '012012012'.includes(usual),
    usual,
  );
  // 글의 글꼴도 장을 따라 바뀐다. 줄이는 중(calm)이면 첫 벌이다.
  const faces = await page.evaluate(() => {
    const stage = document.getElementById('stage');
    const screen = stage.querySelector(':scope > .screen:not([hidden])');
    const button = screen.querySelector('button');
    const usual = stage.dataset.boil;
    const read = () =>
      ['0', '1', '2'].map((frame) => {
        stage.dataset.boil = frame;
        return getComputedStyle(button).fontFamily.match(/Yeobaek Pen (\d)/)?.[1];
      });
    const calm = screen.classList.contains('calm');
    screen.classList.remove('calm');
    const moving = read().join('');
    screen.classList.add('calm');
    const still = read().join('');
    screen.classList.toggle('calm', calm);
    stage.dataset.boil = usual;
    return { moving, still };
  });
  check(
    '글꼴은 장을 따라 바뀌고 줄이면 첫 벌이다',
    faces.moving === '012' && faces.still === '000',
    JSON.stringify(faces),
  );
  await page.keyboard.press('F9');
  const hidden = await beats();
  check('F9로 숨기면 흔들리지 않는다', hidden.length === 1, hidden);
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
