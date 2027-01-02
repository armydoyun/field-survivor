/** 오선지: 캐릭터 선택에서 골라 새로고침 · 이어하기 뒤에도 오선지이고, 최종 보스를 감싸고 잡아 이긴다. 휴대폰 크기에서도. */

/**
 * 오선지 판의 시드를 고정한다(판의 시드는 시작한 시각이다). 메트로놈은 2초만 열리는데 점검의 손은 그때에 맞춰
 * 고리를 닫지 않고 계속 돌 뿐이라, 판에 따라 두 번의 기회를 모두 비껴갈 수 있다. 늘 같은 판을 본다.
 */
const SEED = 1;

/** 다른 적 없이 최종 보스만 불러낸다. 무기를 내려놓아 감싸기 전에 죽지 않게 한다. */
export async function summon({ page, play, settle }) {
  await page.evaluate(() => {
    const state = window.marginRun();
    Object.assign(state, { time: 899.9, enemies: [], hazards: [], shots: [], weapons: [] });
    state.player.xpNeed = 1e9;
    state.director.debt = -1e6;
    state.director.nextEvent = 19;
  });
  await play(902, "run.enemies.some((enemy) => enemy.rank === 'boss')");
  await settle();
}

/** 다 지친 최종 보스를 컴퍼스로 마저 잡고 결과 화면까지 간다. */
export async function finish({ page, play, frames }) {
  await page.evaluate(() => {
    const state = window.marginRun();
    state.enemies.find((enemy) => enemy.rank === 'boss').hp = 1;
    state.weapons = [{ id: 'compass', level: 5, evolution: 'A', cooldown: 0, memory: {} }];
  });
  await play(990, "run.status === 'won'");
  await frames(90);
}

export async function staffRun(driver) {
  const { page, check, frames, shoot, shootBoth, screen, focused, circled } = driver;
  const { saved, press, run, reload, play, settle, wrap } = driver;
  check('고르지 않으면 1지면이다', (await run('run.config.stage')) === 'grid');
  await page.evaluate(() => localStorage.removeItem('margin.v1.run'));
  await reload();
  const before = await saved();
  await press('Enter');
  for (let count = 0; count < 4 && !(await focused()).startsWith('지면'); count += 1) {
    await press('w');
  }
  await press('d');
  check('좌우로 오선지를 고른다', (await circled()) === '오선지', await circled());
  check('지면 줄에 초점이 남는다', (await focused()).startsWith('지면'));
  const coats = await page.locator('.character-panel .coat-none').count();
  check('오선지의 덧칠은 처음부터 센다', coats > 0 && (await saved()).tier === before.tier);
  await shootBoth('16-select');
  await page.locator('.line.stage strong').click();
  await frames(2);
  check('지면 줄을 누르면 다음 지면이다', (await circled()) === '모눈', await circled());
  await page.locator('.line.stage').getByText('오선지', { exact: true }).click();
  await reload();
  await press('Enter');
  const chosen = await page.locator('.line.stage [aria-current]').textContent();
  check('고른 지면을 기억한다', chosen === '오선지', chosen);
  // 이어 아래에서 새로 고치면 시계는 원래대로 돌아온다.
  await page.evaluate((seed) => (Date.now = () => seed), SEED);
  await press('Enter');
  check('오선지에서 시작한다', (await run('run?.config.stage')) === 'staff', await screen());
  await play(40);
  await settle();
  await shoot('16-staff');
  await press('Escape');
  await reload();
  check('이어하기에 지면이 보인다', (await focused()).includes('오선지'), await focused());
  await press('Enter');
  check('이어해도 오선지다', (await run('run?.config.stage')) === 'staff');
  await press('Escape');
  await settle();
  await summon(driver);
  const metronome = "run.enemies.find((enemy) => enemy.type === 'metronome')";
  check('메트로놈의 둘레를 돌면 멈춘다', await wrap('halt', metronome));
  await frames(12);
  await shoot('17-metronome');
  await finish(driver);
  check('오선지에서 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await shootBoth('18-staff-result');
  const after = await saved();
  check('1지면의 덧칠은 그대로다', JSON.stringify(after.tiers) === JSON.stringify(before.tiers));
  const { tiers } = after.stages.staff;
  check('오선지에서 이긴 단계가 남는다', Object.values(tiers).join() === '0');
  const stamped = ['halt', 'finale'].every((id) => after.stamps.includes(id));
  check('멈춤과 연주 끝 도장을 찍는다', stamped);
}

/** 휴대폰에서 오선지 한 판. 캐릭터 선택 화면에서 시작한다. */
export async function staffOnPhone({ driver, tap, look, check }) {
  const { page, run, screen, play, settle, frames } = driver;
  await tap(page.locator('.line.stage').getByText('오선지', { exact: true }));
  check('지면을 손가락으로 고른다', (await driver.saved()).stage === 'staff');
  await look('캐릭터-오선지');
  await tap(page.locator('[data-character="clerk"]'));
  await tap(page.locator('.character-panel .primary'));
  check('오선지에서 시작한다', (await run('run?.config.stage')) === 'staff', await screen());
  await play(75);
  await settle();
  await look('오선지');
  await summon(driver);
  await play((await run('run.time')) + 4);
  await look('메트로놈');
  await finish(driver);
  check('오선지에서 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await frames(25);
  await look('결과-오선지');
}
