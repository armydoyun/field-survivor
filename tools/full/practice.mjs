/** 연습장: 처음 켠 사람이 '시작'을 누르면 열리고, 네 걸음을 끝까지 하면 캐릭터 선택이다. */
export async function practiceRun(driver) {
  const { page, check, frames, shoot, screen, press, saved, run } = driver;
  const step = () => run('run.practice?.step');
  check('처음 켠 사람의 시작은 연습장이다', (await step()) === 'move', await screen());
  await frames(30);
  await shoot('01-practice-1');
  await press('Escape');
  check('ESC로 건너뛰면 캐릭터 선택이다', (await screen()) === 'select');
  check('다시 저절로 열지 않는다고 적는다', (await saved()).practiced);
  await press('Escape');
  await page.locator('#stage .screen button', { hasText: '연습장' }).click();
  await frames(25);
  for (const [id, name] of [
    ['move', '움직이기'],
    ['wrap', '먼지 셋 감싸기'],
    ['box', '낙서 상자 열기'],
    ['grow', '별 줍기'],
  ]) {
    await frames(20);
    await shoot(`01-practice-${id}`);
    const done = await page.evaluate((want) => window.drive.practice(want), id);
    check(`연습장: ${name}`, done);
  }
  await frames(30);
  check('연습장의 카드', (await screen()) === 'choice');
  await press('1');
  await frames(150);
  check('다 하면 캐릭터 선택이다', (await screen()) === 'select', await screen());
  const { records, stamps } = await saved();
  const kept = await page.evaluate(() => localStorage.getItem('margin.v1.run'));
  check('연습은 기록도 저장도 남기지 않는다', records.time === 0 && stamps.length === 0 && !kept);
}
