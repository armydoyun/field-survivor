/** 마우스로 움직이기: 카드를 누른 것은 이동이 아니고, 누르고 끌기 · 짧게 누르기 · 버리기가 되는가. */
export async function pointerMoves(driver) {
  const { page, check, frames, screen, press, play, run, shoot } = driver;
  const { width, height } = page.viewportSize();
  const scale = Math.min(width / 1280, height / 720);
  const move = (x, y) => page.mouse.move(width / 2 + x * scale, height / 2 + y * scale);
  const at = () => run('({ x: run.player.x, y: run.player.y })');
  /** 판을 이만큼 돌리는 동안 움직인 거리. 싸움에 휘말리지 않게 적을 치운다. */
  const moved = async (count) => {
    const before = await at();
    await run('(run.enemies.length = 0, run.hazards.length = 0, (run.player.invulnerable = 9))');
    await frames(count);
    const after = await at();
    return { x: after.x - before.x, y: after.y - before.y };
  };
  const still = ({ x, y }) => Math.hypot(x, y) < 0.01;

  await move(200, 0);
  await page.mouse.down();
  check('누르면 판이 시작되고 누른 쪽으로 간다', (await moved(30)).x > 60);
  await move(0, -200);
  const up = await moved(30);
  check('누른 채 끌면 끈 쪽으로 간다', up.y < -60 && Math.abs(up.x) < 1);
  await page.mouse.down({ button: 'right' });
  await page.mouse.up({ button: 'right' });
  const kept = await moved(30);
  check('누른 채 우클릭해도 걷던 것이 이어진다', kept.y < -60);
  const blocked = await page.evaluate(() =>
    [document.body, document.getElementById('paper'), document.getElementById('stage')].every(
      (on) => !on.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
    ),
  );
  check('우클릭 메뉴가 뜨지 않는다', blocked);
  await page.mouse.up();
  check('떼면 멈춘다', still(await moved(20)));

  const from = await at();
  await move(180, 120);
  await page.mouse.down();
  await page.mouse.up();
  await moved(15);
  await shoot('13-goal');
  await moved(90);
  const to = await at();
  const miss = Math.hypot(to.x - from.x - 180, to.y - from.y - 120);
  check('짧게 누르면 그 자리에 가서 멈춘다', miss < 6, `${miss.toFixed(1)}px`);
  check('도착한 뒤 떨지 않는다', still(await moved(30)));

  await move(300, 0);
  await page.mouse.down();
  await page.mouse.up();
  await moved(5);
  await press('Escape', 'Escape');
  check('일시정지 뒤에 혼자 걷지 않는다', (await screen()) === 'play' && still(await moved(20)));

  await play((await run('run.time')) + 60, "run.status === 'choosing'");
  for (let count = 0; count < 60 && (await screen()) !== 'choice'; count += 1) await frames(1);
  check('레벨업 카드가 떴다', (await screen()) === 'choice');
  // 레벨이 한꺼번에 둘 오른 판이면 고른 뒤에 카드가 또 뜬다. 여기서는 한 장만 본다.
  await run('(run.player.xp = 0)');
  await page.locator('.card').first().click();
  await page.locator('.choice .plain').click();
  const same = (await screen()) === 'choice' && (await run('run.player.rerolls')) > 0;
  check('카드가 뜬 직후의 클릭은 무시한다', same);
  await frames(25);
  await page.locator('.card').first().click();
  await frames(2);
  check('카드를 누른 것은 이동이 아니다', (await screen()) === 'play' && still(await moved(20)));
  await run("(run.status = 'choosing', run.choices = [{ kind: 'heal', amount: 1 }])");
  for (let count = 0; count < 60 && (await screen()) !== 'choice'; count += 1) await frames(1);
  await page.locator('.card').first().focus();
  await page.keyboard.press('Enter');
  check('키보드로는 바로 고른다', (await screen()) === 'play');
}
