/** 완성형 16개를 한 번씩 무리 속에서 쓴다. */
export async function evolutions(driver) {
  const { page, check, shoot, play, settle, run } = driver;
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
}
