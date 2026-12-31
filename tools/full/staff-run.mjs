/** 오선지: #debug=staff로 새 판을 열어 새로고침 · 이어하기 뒤에도 오선지이고, 최종 보스를 잡으면 이기는가. */
export async function staffRun(driver, url) {
  const { page, check, frames, shoot, screen, saved, press, run, reload, play, settle } = driver;
  const { wrap } = driver;
  check('#debug만으로는 1지면이다', (await run('run.config.stage')) === 'grid');
  await page.goto('about:blank');
  await page.goto(`${url}#debug=staff`);
  await page.evaluate(() => localStorage.removeItem('margin.v1.run'));
  await reload();
  const before = await saved();
  await press('Enter', 'Enter');
  check('오선지에서 시작한다', (await run('run?.config.stage')) === 'staff', await screen());
  await play(40);
  await settle();
  await shoot('16-staff');
  await press('Escape');
  await reload();
  await press('Enter');
  check('이어해도 오선지다', (await run('run?.config.stage')) === 'staff');
  await press('Escape');
  await settle();
  await page.evaluate(() => {
    const state = window.marginRun();
    // 무기를 내려놓아 감싸기 전에 죽지 않게 한다.
    Object.assign(state, { time: 899.9, enemies: [], hazards: [], shots: [], weapons: [] });
    state.player.xpNeed = 1e9;
    state.director.debt = -1e6;
    state.director.nextEvent = 10;
  });
  await play(902, "run.enemies.some((enemy) => enemy.rank === 'boss')");
  await settle();
  const metronome = "run.enemies.find((enemy) => enemy.type === 'metronome')";
  check('메트로놈의 둘레를 돌면 멈춘다', await wrap('halt', metronome));
  await frames(12);
  await shoot('17-metronome');
  await page.evaluate(() => {
    const boss = window.marginRun().enemies.find((enemy) => enemy.rank === 'boss');
    boss.hp = 1;
    window.marginRun().weapons = [
      { id: 'compass', level: 5, evolution: 'A', cooldown: 0, memory: {} },
    ];
  });
  await play(990, "run.status === 'won'");
  await frames(90);
  check('오선지에서 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  const after = await saved();
  check('1지면의 덧칠은 그대로다', JSON.stringify(after.tiers) === JSON.stringify(before.tiers));
}
