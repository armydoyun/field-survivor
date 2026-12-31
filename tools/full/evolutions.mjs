/** 완성형 16개를 한 번씩 무리 속에서 쓴다. */
export async function evolutions(driver) {
  const { page, check, shoot, shootBoth, press, frames, play, settle, run } = driver;
  /** 무기 넷씩, 완성형 하나를 정해 11분의 무리 속에 세운다. */
  for (const branch of ['A', 'B']) {
    for (const ids of [
      ['pencil', 'ruler', 'compass', 'tack'],
      ['band', 'stapler', 'marker', 'plane'],
    ]) {
      await settle();
      await page.evaluate(
        ([list, pick]) => {
          const state = window.marginRun();
          Object.assign(state, { time: 662, zones: [], shots: [] });
          state.stats.damage = {};
          state.director.nextEvent = 99;
          state.player.xpNeed = Infinity;
          state.weapons = list.map((id) => ({
            id,
            level: 5,
            evolution: pick,
            cooldown: 0,
            memory: {},
          }));
        },
        [ids, branch],
      );
      await play(677);
      const damage = await run('run.stats.damage');
      const idle = ids.filter((id) => !(damage[id] > 0));
      check(`완성형 ${branch}: ${ids.join(' · ')}`, idle.length === 0, idle.join(' '));
      await shoot(`13-${branch}-${ids[0]}`);
    }
  }

  // 칸이 모두 찼을 때의 전투 정보 · 일시정지 · 완성형 카드(가장 넓은 네 장)
  await settle();
  await page.evaluate(() => {
    const ids = ['carbon', 'glue', 'echo', 'blotter'];
    window.marginRun().passives = ids.map((id) => ({ id, level: 2 }));
  });
  await frames(2);
  const owned = await page.evaluate(() =>
    [...document.querySelectorAll('.owned-row')].map((row) => row.children.length),
  );
  check('왼쪽 위에 가진 것이 모두 보인다', owned.join() === '4,4', owned.join());
  await press('Escape');
  await shootBoth('13-full-pause');
  // 일시정지에서 계속하면 고르던 카드로 돌아온다.
  await page.evaluate(() => {
    const state = window.marginRun();
    state.weapons[0].evolution = null;
    const { id } = state.weapons[0];
    state.status = 'choosing';
    state.choices = [
      { kind: 'evolve', id, branch: 'A' },
      { kind: 'evolve', id, branch: 'B' },
      { kind: 'heal', amount: 30 },
      { kind: 'gold', amount: 20 },
    ];
  });
  await press('Escape');
  check('완성형 카드', (await page.locator('.card.evolve canvas:not(.pen)').count()) === 2);
  await shootBoth('13-four-cards');
  await press('3');
}
