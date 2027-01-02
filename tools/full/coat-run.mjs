/**
 * 두 번째 판: 덧칠을 골라 시작해 보스 셋을 감싸고, 감싼 채로 새로고침해 이어하고, 이겨서 도장과 다음 단계를 받는다.
 * 보스는 시각을 앞당겨 정해진 사건으로 부르고, 감싸기는 실제 키로 둘레를 돌아서 한다.
 */

/** 보스마다: 나오는 시각, 통하는 순간에 가운데가 되는 것 */
const WRAPS = [
  {
    id: 'unfold',
    at: 300,
    find: "run.enemies.find((e) => e.type === 'crumple' && e.phase === 'rest')",
  },
  {
    id: 'wipe',
    at: 600,
    find: "(() => { const h = run.hazards.find((h) => h.attack === 'puddle'); return h && { ...h, radius: h.shape.radius }; })()",
  },
  {
    id: 'jam',
    at: 900,
    find: "run.enemies.find((e) => e.type === 'shredder')",
  },
];

export async function coatRun(driver) {
  const { page, check, frames, shoot, shootBoth, screen, focused, circled, saved } = driver;
  const { press, wrap, settle, run, snapshot, reload, play } = driver;

  /** 다른 적 없이 그 시각의 보스만 불러낸다. 무기를 내려놓아 감싸기 전에 죽지 않게 한다. */
  const summon = (at) =>
    page.evaluate((time) => {
      const state = window.marginRun();
      // 모눈의 사건 가운데 그 보스의 순번(data/stages/grid.ts)
      const event = { 300: 5, 600: 11, 900: 19 }[time];
      Object.assign(state, { time: time - 0.1, enemies: [], hazards: [], shots: [], weapons: [] });
      state.player.xpNeed = 1e9;
      state.director.debt = -1e6;
      state.director.nextEvent = event;
    }, at);

  await settle();
  await press('Escape', 'd', 'd', 'd', 'Enter');
  check('결과에서 캐릭터 선택으로', (await screen()) === 'result');
  await press('d', 'Enter');
  const before = await saved();
  // 카드 줄에서 서기를 고르고 덧칠 줄로 내려간다.
  for (let count = 0; count < 6 && !(await focused()).startsWith('서기'); count += 1) {
    await press('a');
  }
  await press('s', 'd');
  check('서기로 덧칠 1을 고른다', (await circled()) === '1', await circled());
  await press('Enter');
  check('덧칠 1로 시작한다', (await run('run.config.tier')) === 1);
  check('가진 도장을 판이 안다', (await run('run.config.stamps.length')) === before.stamps.length);
  await play(2);

  for (const { id, at, find } of WRAPS) {
    await settle();
    await summon(at);
    check(`${id}: 둘레를 돌면 통한다`, await wrap(id, find));
    await frames(12);
    await shoot(`14-${id}`);
    const fresh = !before.stamps.includes(id);
    check(`${id}: 도장이 찍힌다`, (await run(`run.stats.stamps.includes('${id}')`)) === fresh);
    if (id === 'wipe') continue;
    // 걸려 있는 도중에 끊겨도 남은 시간까지 그대로 이어진다.
    await press('Escape');
    const left = await snapshot();
    await reload();
    check(`${id}: 이어하기에 덧칠이 보인다`, (await focused()).includes('덧칠 1'), await focused());
    await press('Enter');
    check(`${id}: 멈춘 채로 이어진다`, (await snapshot()) === left);
    await press('Escape');
    check(`${id}: 보스가 아직 걸려 있다`, await run('run.enemies.some((e) => e.wrap?.held > 0)'));
  }

  await page.evaluate(() => {
    const state = window.marginRun();
    const boss = state.enemies.find((enemy) => enemy.type === 'shredder');
    boss.hp = 1;
    state.weapons = [{ id: 'compass', level: 5, evolution: 'A', cooldown: 0, memory: {} }];
  });
  await play(990, "run.status === 'won'");
  await frames(90);
  check('덧칠 1로 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await shootBoth('15-result');
  const after = await saved();
  const added = after.stamps.filter((id) => !before.stamps.includes(id));
  const text = await page.evaluate(() => document.querySelector('.screen').textContent);
  const earned = Number(/얻은 골드\+(\d+)/.exec(text)?.[1]);
  check('이긴 단계가 남는다', after.tiers.clerk === 1 && text.includes('1단계'));
  check('다음 단계가 열린다', text.includes('덧칠 2단계'));
  check('같은 도장은 한 번만 남는다', new Set(after.stamps).size === after.stamps.length);
  check(
    '골드 = 판의 골드 + 새 도장 × 100',
    after.gold === before.gold + earned + added.length * 100,
    `+${earned}, 도장 ${added.length}개`,
  );
  await press('Enter');
  check('다시 시작해도 고른 단계 그대로다', (await run('run.config.tier')) === 1);
  check(
    '찍은 도장은 다시 찍지 않는다',
    (await run('run.config.stamps.length')) === after.stamps.length,
  );
}
