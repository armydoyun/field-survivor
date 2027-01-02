/** 도감: 한 판을 이긴 뒤의 적 · 보스 갈피를 키보드와 마우스로 본다. 제목에서 시작해 제목으로 돌아온다. */
export async function bookChecks(driver) {
  const { page, check, press, shootBoth, screen, saved, focused } = driver;
  await press('d', 'd', 'Enter');
  check('도감이 열린다', (await screen()) === 'book');
  const { seen } = await saved();
  check('지운 수가 저장된다', seen.dust > 0 && seen.crumple === 1, JSON.stringify(seen));
  await shootBoth('11-book');
  const page2 = () => page.locator('.book-page').textContent();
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
  await press('Escape');
  check('ESC로 제목에 돌아온다', (await screen()) === 'title');
  await page.locator('#stage .screen .primary').focus();
}
