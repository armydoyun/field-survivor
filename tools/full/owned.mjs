/**
 * 가진 것 자세히 보기: 올리면 설명(판은 계속), 누르면 멈춤, 레벨업 화면에서도 뜨고,
 * 무기 8 · 완성형 16 · 도구 · 올가미의 설명이 창을 넘치지 않는다.
 */

const WEAPONS = ['pencil', 'ruler', 'compass', 'tack', 'band', 'stapler', 'marker', 'plane'];
const PASSIVES = ['lead', 'coffee', 'lens', 'shoes', 'magnet', 'bandage'];
const MORE = ['inkwell', 'carbon', 'glue', 'echo', 'blotter'];

/** 칸을 꽉 채운 판 여럿: 완성 전(Lv3) · A · B, 도구는 네 개씩 */
export function fullBuilds() {
  const passives = [...PASSIVES, ...MORE];
  const builds = [];
  for (const [index, evolution] of [null, 'A', 'B', null].entries()) {
    const level = evolution ? 5 : index === 0 ? 3 : 5;
    for (let half = 0; half < 2; half += 1) {
      const weapons = WEAPONS.slice(half * 4, half * 4 + 4);
      builds.push({ weapons, level, evolution });
    }
  }
  return builds.map((build, index) => {
    const from = (index % 3) * 4;
    return {
      ...build,
      passives: passives
        .slice(from, from + 4)
        .concat(passives)
        .slice(0, 4),
    };
  });
}

/** 판의 가진 것을 바꾼다. */
export async function equip(driver, { weapons, passives, level, evolution }) {
  await driver.run(`(() => {
    run.weapons = ${JSON.stringify(weapons)}.map((id) =>
      ({ id, level: ${level}, evolution: ${JSON.stringify(evolution)}, cooldown: 0, memory: {} }));
    run.passives = ${JSON.stringify(passives)}.map((id) =>
      ({ id, level: ['glue', 'echo', 'blotter'].includes(id) ? 2 : id === 'carbon' ? 1 : 3 }));
    run.stats.damage = { loop: 98765, pencil: 123456 };
  })()`);
  await driver.frames(3);
}

/** 요소가 창 안에 다 들어오고 글이 밖으로 넘치지 않는가. 펜 그림의 빈 둘레는 세지 않는다. */
const fits = (page, selector) =>
  page.evaluate((query) => {
    const box = document.querySelector(query);
    const outer = box.getBoundingClientRect();
    const window = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const within = (inner, { left, top, right, bottom }) =>
      inner.left >= left - 1 &&
      inner.top >= top - 1 &&
      inner.right <= right + 1 &&
      inner.bottom <= bottom + 1;
    const parts = [...box.querySelectorAll('*:not(.pen)')];
    return (
      within(outer, window) && parts.every((part) => within(part.getBoundingClientRect(), outer))
    );
  }, selector);

/** 일시정지 화면의 목록을 하나씩 골라 보며 넘치는 것을 센다. */
async function everyDetail(driver, choose) {
  const { page } = driver;
  const cut = [];
  const picks = page.locator('.pick');
  for (let index = 0; index < (await picks.count()); index += 1) {
    await choose(picks.nth(index));
    const ok = (await fits(page, '.detail')) && (await fits(page, '.picks'));
    const last = await fits(page, '.screen.pause .row');
    if (!ok || !last) cut.push(await picks.nth(index).innerText());
  }
  return cut;
}

export async function ownedChecks(driver) {
  const { page, check, frames, screen, run, shoot, press } = driver;
  await driver.settle();
  const builds = fullBuilds();
  await equip(driver, builds[0]);
  await run('(run.enemies.length = 0, run.hazards.length = 0, (run.player.invulnerable = 99))');
  const icon = page.locator('.owned').first();

  const before = await run('run.time');
  await icon.hover();
  await frames(30);
  check('올리면 설명이 뜬다', await page.locator('.tip').isVisible());
  check(
    '올려도 판은 멈추지 않는다',
    (await screen()) === 'play' && (await run('run.time')) > before,
  );
  await shoot('14-tip');
  await page.mouse.move(600, 500);
  await frames(2);
  check('벗어나면 사라진다', !(await page.locator('.tip').isVisible()));

  const at = await run('({ x: run.player.x, y: run.player.y })');
  await icon.click();
  await frames(20);
  check('누르면 멈춘다', (await screen()) === 'pause');
  const chosen = await page.locator('.pick[aria-current]').innerText();
  check('누른 것이 골라져 있다', chosen.startsWith('연필'), chosen);
  const name = await page.locator('.detail .name').innerText();
  await press('ArrowUp', 'ArrowDown');
  check(
    '위 키로 목록을 옮기면 설명이 따라 바뀐다',
    (await page.locator('.detail .name').innerText()) !== name,
  );
  await shoot('15-detail');
  await press('Escape');
  const after = await run('({ x: run.player.x, y: run.player.y })');
  const moved = Math.hypot(after.x - at.x, after.y - at.y);
  check(
    'ESC로 계속하고, 아이콘을 누른 것은 걷기가 아니다',
    (await screen()) === 'play' && moved < 0.01,
  );
  const focus = await page.evaluate(() => document.activeElement.tagName);
  await press('Enter', 'Space');
  const tabbable = await page.locator('.owned:not([tabindex="-1"])').count();
  check(
    '누른 뒤 초점이 남지 않고 Tab에도 끼지 않는다',
    focus === 'BODY' && tabbable === 0 && (await screen()) === 'play',
    `${focus} ${tabbable} ${await screen()}`,
  );

  const cut = [];
  for (const build of builds) {
    await equip(driver, build);
    await page.locator('.owned').first().click();
    await frames(2);
    cut.push(...(await everyDetail(driver, (pick) => pick.click())));
    await press('Escape');
    for (const item of await page.locator('.owned').all()) {
      await item.hover();
      await frames(2);
      if (!(await fits(page, '.tip'))) cut.push(await item.getAttribute('aria-label'));
    }
    await page.mouse.move(600, 500);
  }
  check('가득 찬 가진 것의 설명이 모두 넘치지 않는다', cut.length === 0, cut.join(' '));

  await run("(run.status = 'choosing', run.choices = [{ kind: 'heal', amount: 1 }])");
  for (let count = 0; count < 60 && (await screen()) !== 'choice'; count += 1) await frames(1);
  await page.locator('.owned').first().hover();
  await frames(2);
  check('레벨업 화면에서도 설명이 뜬다', await page.locator('.tip').isVisible());
  await shoot('16-tip-choice');
  await page.locator('.owned').first().click();
  await frames(30);
  check('레벨업 화면에서는 눌러도 그대로다', (await screen()) === 'choice');
  await press('1');
  check('카드를 고르면 설명이 닫힌다', !(await page.locator('.tip').isVisible()));
}

/** 휴대폰: 톡 치면 멈추고, 레벨업 화면에서는 설명이 뜨고 다른 곳을 치면 닫힌다. */
export async function ownedOnPhone({ driver, tap, look, check }) {
  const { page, run, screen, frames } = driver;
  await equip(driver, fullBuilds()[3]);
  const size = await page.locator('.owned').first().boundingBox();
  check('가진 것의 아이콘이 칠 만하다', Math.min(size.width, size.height) >= 30, `${size.width}px`);
  await page.locator('.owned').first().tap();
  await frames(2);
  check('아이콘을 톡 치면 멈춘다', (await screen()) === 'pause');
  check(
    '손가락이 조이스틱을 만들지 않았다',
    !(await page.locator('#stick canvas').first().isVisible()),
  );
  const cut = [];
  for (const build of fullBuilds()) {
    await equip(driver, build);
    // 가진 것이 바뀌었으므로 일시정지 화면을 다시 연다.
    await tap(page.locator('.screen button', { hasText: '계속' }));
    await page.locator('.owned').first().tap();
    await frames(2);
    cut.push(...(await everyDetail(driver, (pick) => pick.tap())));
  }
  check('가득 찬 가진 것의 설명이 모두 넘치지 않는다', cut.length === 0, cut.join(' '));
  await look('가진 것');
  await run("(run.status = 'choosing', run.choices = [{ kind: 'heal', amount: 1 }])");
  await tap(page.locator('.screen button', { hasText: '계속' }));
  for (let count = 0; count < 60 && (await screen()) !== 'choice'; count += 1) await frames(1);
  await frames(25);
  await page.locator('.owned').first().tap();
  await frames(2);
  check(
    '레벨업 화면에서 톡 치면 설명이 뜬다',
    (await screen()) === 'choice' && (await page.locator('.tip').isVisible()),
  );
  check('설명이 창 안에 있다', await fits(page, '.tip'));
  await page.screenshot({ path: `${driver.shots}/21-${page.viewportSize().width}-설명.png` });
  await page.locator('.screen.choice h2').tap();
  await frames(2);
  check('다른 곳을 치면 닫힌다', !(await page.locator('.tip').isVisible()));
  await page.locator('.card').first().tap();
  await frames(2);
}
