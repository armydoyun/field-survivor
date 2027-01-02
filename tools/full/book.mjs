/** 도감: 한 판을 이긴 뒤의 갈피들을 키보드와 마우스로 본다. 제목에서 시작해 제목으로 돌아온다. */
export async function bookChecks(driver) {
  const { page, check, press, shootBoth, screen, saved, focused } = driver;
  await press('d', 'd', 'Enter');
  check('도감이 열린다', (await screen()) === 'book');
  const { seen } = await saved();
  check('지운 수가 저장된다', seen.dust > 0 && seen.crumple === 1, JSON.stringify(seen));
  await shootBoth('11-book');
  const page2 = () => page.locator('.book-leaf:not([hidden])').textContent();
  check('만난 적의 글이 펼쳐진다', (await page2()).includes(`지금까지 지운 수 ${seen.dust}`));
  const unmet = page.locator('.book-card.unmet').first();
  if ((await unmet.count()) > 0) {
    await unmet.click();
    check('안 만난 것은 ???다', (await page2()).includes('???'));
  }
  await page.locator('.book-card').first().focus();
  await press('w', 'd', 'Enter');
  check('방향키로 보스 갈피를 연다', (await page2()).includes('패턴'), await focused());
  await press('s');
  await shootBoth('11-book-boss');
  for (const [tab, least] of [
    ['무기', 10],
    ['도구', 11],
    ['캐릭터', 6],
    ['그 밖', 6],
  ]) {
    await page.locator('.book .row button', { hasText: tab }).click();
    await page.locator('.book-row').first().focus();
    await driver.frames(2);
    const count = await page.locator('.book-row').count();
    for (let index = 1; index < count; index += 1) await press('s');
    const last = await page.locator('.book-row[aria-current="true"]').textContent();
    const names = await page.locator('.book-row').allTextContents();
    check(`${tab} 갈피: 방향키로 끝까지 펼친다`, count === least && last === names.at(-1), last);
    await shootBoth(`11-book-${tab.replace(' ', '')}`);
  }
  await press('Escape');
  check('ESC로 제목에 돌아온다', (await screen()) === 'title');
  await page.locator('#stage .screen .primary').focus();
}

/** 일시정지에서 열고 닫는다. 판의 시계도 저장도 그대로다. */
export async function bookFromPause(driver) {
  const { page, check, press, screen, run, frames } = driver;
  await press('Escape');
  const kept = () => page.evaluate(() => localStorage.getItem('margin.v1.run'));
  const before = [await run('run.time'), await kept()];
  await page.locator('#stage .screen button', { hasText: '도감' }).click();
  await frames(30);
  check('일시정지에서 도감이 열린다', (await screen()) === 'book');
  await press('Escape');
  check('닫으면 일시정지다', (await screen()) === 'pause');
  const after = [await run('run.time'), await kept()];
  check('판과 저장이 그대로다', after.join() === before.join());
  await press('Escape');
}
