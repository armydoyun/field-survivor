import { readFile, writeFile } from 'node:fs/promises';
import { lettering } from './lettering.mjs';
import { bookChecks, bookFromPause } from './book.mjs';
import { practiceRun } from './practice.mjs';

/**
 * 처음 켠 사람의 한 판: 제목 → 전투 → 상자 → 일시정지 · F9 → 새로고침 · 이어하기 → 보스 셋 → 승리
 * → 구매 → 새로고침(저장) → 풀린 캐릭터로 다시 시작.
 */
export async function firstRun(driver) {
  const {
    page,
    check,
    frames,
    shoot,
    shootBoth,
    screen,
    focused,
    circled,
    saved,
    press,
    play,
    settle,
    run,
    snapshot,
    reload,
  } = driver;
  check('제목 화면', (await screen()) === 'title');
  const picture = () => page.evaluate(() => document.querySelector('.title-demo').toDataURL());
  const first = await picture();
  await frames(150);
  const later = await picture();
  check('제목의 그림이 움직인다', first !== later);
  await page.keyboard.press('F9');
  const hidden = await picture();
  await frames(30);
  check('F9로 숨기면 제목의 그림도 멈춘다', (await picture()) === hidden);
  await page.keyboard.press('F9');
  await frames(150);
  await shootBoth('01-title');
  await lettering(driver);
  await press('Enter');
  await practiceRun(driver);
  await shootBoth('02-select');
  await press('w', 'd');
  check('이기기 전에는 지면이 모눈뿐이다', (await circled()) === '모눈', await focused());
  const card = (id) => page.locator(`[data-character="${id}"]`);
  const chosen = () => page.locator('.character-card[aria-pressed="true"] strong').textContent();
  await press('s', 'd');
  check('좌우로 잠긴 카드도 고른다', (await chosen()) === '제도사', await chosen());
  const panel = await page.locator('.character-panel').textContent();
  check('패널에 여는 조건이 모두 보인다', panel.includes('처치하면 풀립니다'), panel);
  await shootBoth('02-locked');
  await press('Enter');
  check('잠긴 캐릭터로는 시작되지 않는다', (await screen()) === 'select');
  // aria-disabled인 버튼은 Playwright가 기다리기만 해서, 사람처럼 눌러 본다.
  await page.locator('.character-panel .primary').click({ force: true });
  await frames(2);
  check('잠긴 캐릭터의 시작 버튼도 막힌다', (await screen()) === 'select');
  await card('librarian').click();
  await card('clerk').click();
  await frames(2);
  check('카드를 눌러도 바로 시작하지 않는다', (await screen()) === 'select');
  await press('Enter');
  check('전투 시작', (await screen()) === 'play');
  await frames(60);
  check('움직이기 전에는 시간이 멈춰 있다', (await run('run.time')) === 0);

  await play(999, "run.status === 'choosing' && run.player.level >= 4");
  await frames(60);
  check('레벨업 카드', (await screen()) === 'choice');
  await shootBoth('03-choice');
  const motion = await page.evaluate(() => {
    const screen = document.querySelector('.choice');
    const names = () =>
      [screen, screen.querySelector('.cards')].map((item) => getComputedStyle(item).animationName);
    const { animationDuration } = getComputedStyle(screen.querySelector('.cards'));
    const usual = names();
    screen.classList.add('calm');
    const calm = names();
    screen.classList.remove('calm');
    return { usual, calm, animationDuration };
  });
  check(
    '카드는 0.15초에 걸쳐 올라오고, 이펙트를 줄이면 바로 뜬다',
    motion.usual.join() === 'appear,rise' &&
      motion.animationDuration === '0.15s' &&
      motion.calm.join() === 'none,none',
  );
  await press('r');
  check('새로고침 1번', (await run('run.player.rerolls')) === 0);
  await settle();
  await press('m');
  check('M으로 소리가 켜지고 저장된다', (await saved()).settings.sound === true);
  await play(
    200,
    'run.time > 125 && run.enemies.every((enemy) => enemy.rank !== "elite") && run.pickups.every((p) => p.kind !== "chest")',
  );
  await settle();
  await shoot('04-early');
  check(
    '정예를 잡았고 상자가 남지 않았다',
    await run(
      "run.time < 200 && run.enemies.every((e) => e.rank !== 'elite') && run.pickups.every((p) => p.kind !== 'chest')",
    ),
  );

  await settle();
  const before = await run('run.time');
  await page.keyboard.press('F9');
  await frames(120);
  const cover = await page.evaluate(() => [document.title, document.getElementById('game').hidden]);
  await shoot('05-cover');
  check('F9: 화면과 탭 제목이 바뀐다', cover[1] === true && !cover[0].includes('여백'), cover[0]);
  const blank = await page.evaluate(() => {
    const cover = document.getElementById('cover');
    const box = cover.getBoundingClientRect();
    const page = document.documentElement;
    return (
      document.body.innerText.trim() === '' &&
      cover.childNodes.length === 0 &&
      getComputedStyle(cover).backgroundColor === 'rgb(255, 255, 255)' &&
      box.width === window.innerWidth &&
      box.height === window.innerHeight &&
      page.scrollHeight <= window.innerHeight
    );
  });
  check('F9: 글자도 스크롤도 없는 흰 화면이다', blank);
  check('F9: 시간이 멈춘다', (await run('run.time')) === before);
  await page.keyboard.press('F9');
  await frames(2);
  check('F9를 다시 누르면 일시정지로 돌아온다', (await screen()) === 'pause');
  await shootBoth('06-pause');

  await press('Escape');
  await play((await run('run.time')) + 0.5);
  await settle();
  const left = await snapshot();
  await reload();
  const label = await page.evaluate(() => document.activeElement.textContent);
  await shootBoth('06-resume');
  check('새로고침하면 이어하기가 첫 선택이다', label.startsWith('이어하기'), label);
  await press('d', 'Enter');
  await shoot('06-discard');
  check('새로 시작은 한 번 확인한다', (await screen()) === 'discard');
  await press('Escape', 'Enter');
  check('이어하면 일시정지로 열린다', (await screen()) === 'pause');
  check('멈춘 그대로다', (await snapshot()) === left);
  await press('Escape');
  check('계속하면 전투로 돌아온다', (await screen()) === 'play');
  await bookFromPause(driver);

  for (const [at, id, name] of [
    [300, 'crumple', '07-boss1'],
    [600, 'spill', '08-boss2'],
    [900, 'shredder', '09-boss3'],
  ]) {
    await play(at + 6, `run.enemies.some((enemy) => enemy.type === '${id}')`);
    await settle();
    check(`${id} 등장`, await run(`run.enemies.some((enemy) => enemy.type === '${id}')`));
    await shoot(name);
    await play(at + 280, `run.stats.bosses.includes('${id}')`);
    const time = await run('run.time');
    check(
      `${id} 처치`,
      await run(`run.stats.bosses.includes('${id}')`),
      `${(time - at).toFixed(0)}초`,
    );
  }
  await frames(90);
  check('승리 결과 화면', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await shootBoth('10-result');
  const download = page.waitForEvent('download');
  await page.locator('button', { hasText: '그림 저장' }).click();
  const file = await download;
  const png = await readFile(await file.path());
  check(
    '낙서를 1240×1000 PNG로 내려받는다',
    file.suggestedFilename() === 'margin-doodle.png' &&
      png.readUInt32BE(16) === 1240 &&
      png.readUInt32BE(20) === 1000,
    `${png.length} 바이트`,
  );
  await writeFile(`${driver.shots}/10-doodle.png`, png);
  // 아래의 방향키는 '다시 시작'에서 출발한다.
  await page.locator('.screen .primary').focus();
  const opened = await page.locator('.unlock').allTextContents();
  check('오선지가 열렸다고 알린다', opened.join().includes('새 지면이 열렸습니다: 오선지'));
  const won = await saved();
  check(
    '골드 · 보스 · 승리가 저장된다',
    won.gold > 0 && won.bosses.length === 3 && won.records.wins === 1,
    `골드 ${won.gold}`,
  );
  console.log(
    `  레벨 ${await run('run.player.level')} · 처치 ${await run('run.stats.kills')} · 올가미 ${await run('run.stats.loops')}번`,
  );

  await press('d', 'd', 'Enter');
  check('결과에서 영구 강화로', (await screen()) === 'upgrade');
  await press('Enter');
  await shootBoth('11-upgrade');
  const second = await saved();
  check(
    '구매하면 골드가 줄고 레벨이 오른다',
    second.gold === won.gold - 100 && second.upgrades.paper === 1,
  );

  await reload();
  await bookChecks(driver);
  await press('d', 'd', 'd', 'd', 'Enter');
  await shootBoth('12-stamps');
  check('도장첩이 열린다', (await screen()) === 'stamps');
  await press('Escape');
  await press('d', 'd', 'd', 'd', 'd', 'Enter', 's', 's', 's', 's', 's');
  await shootBoth('12-settings');
  check('설정에 선 색 줄이 있다', (await focused()).includes('선 색'), await focused());
  const row = (key) => page.locator(`[data-adjust="${key}"]`);
  const clicked = async (target) => {
    await target.click();
    await frames(2);
    return (await saved()).settings;
  };
  const numbers = await clicked(row('damageNumbers').getByText('전부'));
  check('누른 선택지가 바로 골라진다', numbers.damageNumbers && numbers.allNumbers);
  check(
    '누른 막대까지 음량이 찬다',
    (await clicked(row('volume').locator('.bar').nth(2))).volume === 0.3,
  );
  const locked = row('ink').locator('.option.locked');
  if ((await locked.count()) > 0) {
    check('잠긴 선 색은 눌러도 그대로다', (await clicked(locked.first())).ink === 'blue');
  }
  await press('Escape', 'Enter');
  await press('s', 'd');
  check('이긴 캐릭터는 좌우로 덧칠을 고른다', (await circled()) === '1', await circled());
  await shootBoth('12-unlocked');
  const tier = (text) => page.locator('.coat-line').getByText(text, { exact: true });
  await tier('3').click();
  await tier('없음').click();
  await frames(2);
  check('덧칠을 눌러도 판이 시작되지 않는다', (await screen()) === 'select');
  check('누른 단계가 골라지고 잠긴 단계는 그대로다', (await saved()).tier === 0);
  await tier('1').click();
  await frames(2);
  await press('a', 'w', 'd', 'Enter');
  check(
    '새로고침 뒤에도 풀린 제도사로 시작한다',
    (await run('run.config.characterId')) === 'drafter',
  );
  // 기본 체력은 100이고, 시작할 때 그보다 많으면 산 강화 때문이다.
  check('산 강화가 판에 적용된다', (await run('run.player.maxHp')) > 100);
  await play(3);
  await press('Escape', 'd', 'd', 'd', 'Enter');
  check('포기하면 결과가 나온다', (await screen()) === 'result');
  await press('Enter');
  check('Enter로 바로 다시 시작한다', (await screen()) === 'play' && (await run('run.time')) === 0);
}
