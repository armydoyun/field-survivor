/** 휴대폰: 제목부터 도장첩까지 손가락만으로. 진짜 터치 이벤트를 보낸다. */
import { createDriver } from './driver.mjs';
import { createFingers } from './fingers.mjs';
import { joystick } from './joystick.mjs';
import { manuscriptOnPhone } from './manuscript-run.mjs';
import { ownedOnPhone } from './owned.mjs';
import { staffOnPhone } from './staff-run.mjs';

/** 손가락으로 누를 만한 크기(실제 px). 새로 만든 것 · 원래 있던 버튼 */
const FINGER = { pause: 40, button: 34 };

export async function phone(browser, shots, url, { width, height, density }) {
  const driver = await createDriver(browser, shots, {
    viewport: { width, height },
    deviceScaleFactor: density,
    hasTouch: true,
    isMobile: true,
  });
  const { page, check: note, frames, screen, run, saved } = driver;
  const check = (name, passed, detail) => note(`${width}×${height} 터치: ${name}`, passed, detail);
  await page.goto(`${url}#debug`);
  await frames(2);
  const fingers = await createFingers(page);
  const scale = Math.min(width / 1280, height / 720);
  const at = (x, y) => [width / 2 + x * scale, height / 2 + y * scale];
  const tap = async (target, options) => {
    await target.tap(options);
    // 저절로 뜬 화면은 0.35초 뒤부터 눌린다.
    await frames(25);
  };
  /** 창 크기 신호는 조금 늦게 온다. */
  const resize = async (size) => {
    await page.setViewportSize(size);
    await page.waitForTimeout(250);
    await frames(2);
  };
  const button = (text) => page.locator('#stage .screen button', { hasText: text }).first();

  /** 보이는 버튼이 모두 창 안에 있고 누를 만한가. 키 이름이 남아 있지 않은가. */
  const look = async (name) => {
    const small = await page.evaluate(() =>
      Math.min(
        ...[...document.querySelectorAll('.screen button')].map(
          (item) => item.getBoundingClientRect().height,
        ),
      ),
    );
    check(`${name}의 버튼이 누를 만하다`, small >= FINGER.button, `${small.toFixed(0)}px`);
    const words = await page.evaluate(() => document.getElementById('stage').innerText);
    check(`${name}에 키 안내가 없다`, !/ESC|Enter|F9|WASD|위아래|숫자 키|\([RM]\)/.test(words));
    await driver.whole(`폰 ${name}`);
    await page.screenshot({ path: `${shots}/20-${width}-${name}.png`, animations: 'disabled' });
  };

  await look('제목');
  await tap(button('도감'));
  await look('도감');
  await tap(button('보스'));
  check('도감의 보스 갈피', (await page.locator('.book-card').count()) === 5);
  for (const tab of ['무기', '도구', '캐릭터', '그 밖']) {
    await tap(button(tab));
    await tap(page.locator('.book-row').last());
    await look(`도감-${tab.replace(' ', '')}`);
  }
  await tap(button('뒤로'));
  await tap(button('도장첩'));
  check('도장첩', (await screen()) === 'stamps');
  await look('도장첩');
  await tap(button('뒤로'));
  await tap(button('설정'));
  await look('설정');
  await tap(page.locator('[data-adjust="sound"]').getByText('켬'));
  await tap(page.locator('[data-adjust="volume"] .bar').nth(3));
  const { settings } = await saved();
  check('설정을 바꾼다', settings.sound && settings.volume === 0.4, String(settings.volume));
  await tap(button('뒤로'));
  await tap(button('영구 강화'));
  await look('영구 강화');
  await tap(button('뒤로'));
  await tap(button('시작'));
  check('처음에는 연습장이 열린다', (await run('run.practice?.step')) === 'move');
  await page.screenshot({ path: `${shots}/20-${width}-연습장.png`, animations: 'disabled' });
  const skip = page.locator('.hud .practice-skip');
  const size = await skip.boundingBox();
  check('건너뛰기가 누를 만하다', size.height >= FINGER.button, `${size.height.toFixed(0)}px`);
  await tap(skip);
  check('건너뛰면 캐릭터 선택이다', (await screen()) === 'select');
  await look('캐릭터');
  const locked = page.locator('.line.stage .option.locked');
  // 잠긴 지면은 둘(오선지 · 원고지)이다.
  await tap(locked.first());
  check(
    '잠긴 지면은 눌러도 그대로다',
    (await locked.count()) === 2 && (await screen()) === 'select',
  );
  const start = page.locator('.character-panel .primary');
  await tap(page.locator('[data-character="drafter"]'));
  check('잠긴 카드도 고른다', (await page.locator('.character-panel.locked').count()) === 1);
  await look('캐릭터-잠김');
  await tap(start, { force: true });
  check('잠긴 캐릭터는 시작되지 않는다', (await screen()) === 'select');
  await tap(page.locator('[data-character="clerk"]'));
  check('카드를 눌러도 바로 시작하지 않는다', (await screen()) === 'select');
  await tap(start);
  check('판을 시작한다', (await screen()) === 'play');

  const moved = async (count) => {
    const before = await run('({ x: run.player.x, y: run.player.y })');
    await run('(run.enemies.length = 0, run.hazards.length = 0, (run.player.invulnerable = 9))');
    await frames(count);
    const after = await run('({ x: run.player.x, y: run.player.y })');
    return { x: after.x - before.x, y: after.y - before.y };
  };
  await page.screenshot({ path: `${shots}/20-${width}-판.png` });
  const thumb = await joystick({ width, height, fingers, moved, frames, page, shots, check });

  const pause = page.locator('.hud-pause');
  const box = await pause.boundingBox();
  check('일시정지 버튼의 크기', Math.min(box.width, box.height) >= FINGER.pause, `${box.width}px`);
  const covered = await page.evaluate(() => {
    const own = document.querySelector('.hud-pause').getBoundingClientRect();
    return ['.kills', '.time', '.hud-left', '.toasts', '.boss-bars'].filter((name) => {
      const words = document.createRange();
      words.selectNodeContents(document.querySelector(name));
      const other = words.getBoundingClientRect();
      return other.right > own.left && other.bottom > own.top && other.top < own.bottom;
    });
  });
  check('일시정지 버튼이 글을 가리지 않는다', covered.length === 0, covered.join(' '));
  const middle = [box.x + box.width / 2, box.y + box.height / 2];
  await fingers('touchStart', thumb, middle);
  await fingers('touchEnd', [...middle, 1]);
  await frames(2);
  check('멈추면 조이스틱이 사라진다', !(await page.locator('#stick canvas').first().isVisible()));
  check('한 손가락을 댄 채 다른 손가락으로 멈춘다', (await screen()) === 'pause');
  await fingers('touchEnd');
  await look('일시정지');
  await tap(button('설정'));
  await look('판 안의 설정');
  await tap(button('뒤로'));
  await tap(button('계속'));
  check('계속한다', (await screen()) === 'play' && Math.abs((await moved(20)).y) < 0.01);

  await tap(pause);
  check('버튼을 눌러 멈춘다', (await screen()) === 'pause');
  await tap(button('계속'));
  await resize({ width: height, height: width });
  check('세로로 들면 안내가 뜨고 멈춘다', await page.locator('#rotate').isVisible());
  await page.screenshot({ path: `${shots}/20-${width}-세로.png` });
  await resize({ width, height });
  const hidden = !(await page.locator('#rotate').isVisible());
  check('가로로 돌리면 일시정지로 돌아온다', hidden && (await screen()) === 'pause');
  await tap(button('계속'));

  // 주소창이 펴져 창이 낮아져도 화면이 따라간다.
  await resize({ width, height: height - 50 });
  const fits = await page.evaluate(() => {
    const { left, top, right, bottom } = document.getElementById('paper').getBoundingClientRect();
    return left >= -1 && top >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1;
  });
  check('창이 낮아지면 화면이 맞춰 줄어든다', fits);
  await resize({ width, height });

  await run('(run.player.xp = run.player.xpNeed)');
  await run("run.pickups.push({ ...run.pickups[0], kind: 'xp', value: 1, ...run.player, px: 0 })");
  await fingers('touchStart', at(150, 100));
  await fingers('touchMove', at(220, 140));
  await driver.play((await run('run.time')) + 90, "run.status === 'choosing'");
  await fingers('touchEnd');
  for (let count = 0; count < 60 && (await screen()) !== 'choice'; count += 1) await frames(1);
  check('레벨업 카드', (await screen()) === 'choice');
  await page.locator('.card').first().tap();
  check('카드가 뜬 직후의 터치는 무시한다', (await screen()) === 'choice');
  await frames(25);
  await look('레벨업');
  await tap(button('새로고침'));
  check('새로고침', (await run('run.player.rerolls')) === 0);
  await tap(page.locator('.card').first());
  check('카드를 고른다', (await screen()) === 'play');

  await ownedOnPhone({ driver, tap, look, check });

  // 한 판에 얻을 수 있는 것이 한꺼번에 뜨는 가장 긴 결과
  await run(`Object.assign(run.stats, {
    bonusGold: 500,
    bosses: ['crumple', 'spill', 'shredder'],
    stamps: ['firstLoop', 'bigLoop', 'evolved', 'unfold', 'wipe', 'jam'],
  })`);
  await tap(pause);
  await tap(button('포기'));
  check('결과', (await screen()) === 'result');
  await look('결과');
  await tap(button('영구 강화'));
  const { gold } = await saved();
  await tap(page.locator('.line').first());
  check('강화를 산다', (await saved()).gold < gold);
  await crammed({ driver, tap, button, look, check });

  const canvas = await page.evaluate(() => document.getElementById('paper').width);
  const most = Math.ceil(1280 * scale * 2) + 1;
  check('그리는 해상도에 상한이 있다', canvas <= most, `${canvas}px`);
  const slid = await page.evaluate(() => [scrollX, scrollY, visualViewport.scale].join());
  check('밀리거나 확대되지 않았다', slid === '0,0,1', slid);
  check('콘솔 오류 없음', driver.errors.length === 0, driver.errors.slice(0, 3).join(' / '));
  await page.close();
  return driver.failed();
}

/** 모두 채웠을 때의 가장 붐비는 화면: 도장 · 단계 · 기록이 다 있고, 무기와 도구가 네 칸씩이다. */
async function crammed({ driver, tap, button, look, check }) {
  const { page, run, saved, frames, screen } = driver;
  const stamps = [
    ...['firstLoop', 'bigLoop', 'hugeLoop', 'hundredLoops', 'evolved', 'fourEvolved'],
    ...['unfold', 'wipe', 'jam', 'halt', 'untouched', 'won', 'finale', 'thirdCoat'],
    ...['crumbs', 'stuck', 'cap', 'proofed'],
  ];
  const profile = await saved();
  Object.assign(profile, { gold: 5000, stamps, tier: 5, bosses: ['crumple', 'spill', 'shredder'] });
  profile.tiers = { clerk: 5, drafter: 4, librarian: 0 };
  profile.records = { time: 900, kills: 4321, loopBest: 88, wins: 12 };
  await page.evaluate((text) => localStorage.setItem('margin.v1', text), JSON.stringify(profile));
  await page.reload();
  await frames(2);
  await tap(button('도장첩'));
  check('도장이 다 찍혔다', (await page.locator('.stamped').count()) === stamps.length);
  await look('도장첩-가득');
  await tap(button('뒤로'));
  await tap(button('시작'));
  const option = (text) => page.locator('.coat-line').getByText(text, { exact: true });
  const start = page.locator('.character-panel .primary');
  await tap(option('3'));
  check('덧칠을 손가락으로 고른다', (await saved()).tier === 3 && (await screen()) === 'select');
  await tap(option('5'));
  await look('캐릭터-가득');
  await tap(start);
  await run(`(() => {
    const slot = (id) => ({ id, level: 5, evolution: 'A', cooldown: 0, memory: {} });
    run.weapons = ['pencil', 'ruler', 'stapler', 'plane'].map(slot);
    run.passives = ['carbon', 'glue', 'echo', 'blotter'].map((id) => ({ id, level: 3 }));
    run.stats.damage = { loop: 9e4, echo: 3e4, pencil: 8e4, ruler: 7e4, stapler: 6e4, plane: 5e4 };
    run.stats.bosses = ['crumple', 'spill', 'shredder'];
    run.stats.bonusGold = 700;
  })()`);
  await frames(5);
  await page.locator('.hud-pause').tap();
  await frames(2);
  await look('일시정지-가득');
  await run(`(() => {
    run.status = 'choosing';
    const evolve = (branch) => ({ kind: 'evolve', id: 'pencil', branch });
    const rest = [{ kind: 'heal', amount: 30 }, { kind: 'gold', amount: 20 }];
    run.choices = [evolve('A'), evolve('B'), ...rest];
  })()`);
  await tap(button('계속'));
  await look('카드 네 장');
  await tap(page.locator('.card').nth(2));
  await page.locator('.hud-pause').tap();
  await frames(2);
  await tap(button('포기'));
  await look('결과-가득');
  const download = page.waitForEvent('download');
  await tap(button('그림 저장'));
  check('손가락으로 낙서를 저장한다', (await download).suggestedFilename().endsWith('.png'));
  await tap(button('제목으로'));
  await tap(button('시작'));
  await tap(start);
  await run('(run.time = 1)');
  await page.locator('.hud-pause').tap();
  await page.reload();
  await frames(2);
  check('새로고침하면 이어하기가 있다', (await button('이어하기').count()) === 1);
  await look('제목-이어하기');
  await tap(button('새로 시작'));
  await look('접기');
  await tap(button('이어하기'));
  check('이어한다', (await screen()) === 'pause');
  await tap(button('포기'));
  await tap(button('캐릭터 선택'));
  await staffOnPhone({ driver, tap, look, check });
  await manuscriptOnPhone({ driver, tap, button, look, check });
}
