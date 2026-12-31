/**
 * 통합 점검. 빌드한 한 파일을 Chromium에서 file://로 열고 한 판을 처음부터 끝까지 돌린다.
 *   npm run full -- [스크린숏 폴더=test-results/full]
 *
 * 제목 → 전투 → 상자 → 일시정지 · F9 → 새로고침 · 이어하기 → 보스 셋 → 승리 → 구매 → 새로고침(저장) → 풀린 캐릭터로 다시 시작.
 * 이어서 완성형 16개를 한 번씩 쓴다. 브라우저의 시계를 빨리 돌려 15분을 1분 안에 본다.
 * 끝까지 가는지를 보는 것이므로 판에서는 죽지 않게 한다. 균형은 tools/sim-run.ts로 본다.
 */
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = resolve(process.argv[2] ?? 'test-results/full');
await mkdir(shots, { recursive: true });

/** 화면 갱신을 손으로 돌린다. advance(n)이 1/60초씩 n번 진행한다. */
function takeClock() {
  let now = 0;
  let waiting = [];
  performance.now = () => now;
  window.requestAnimationFrame = (callback) => waiting.push(callback);
  // 빨리 넘길 때는 칠하는 것만 건너뛴다. 그리는 코드는 그대로 돌아 오류가 나면 드러난다.
  let blind = false;
  for (const name of ['drawImage', 'fill', 'stroke', 'fillRect', 'fillText', 'strokeText']) {
    const paint = CanvasRenderingContext2D.prototype[name];
    CanvasRenderingContext2D.prototype[name] = function (...args) {
      if (!blind) paint.apply(this, args);
    };
  }
  const press = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  let held = [];
  const hold = (codes) => {
    for (const code of held) if (!codes.includes(code)) press('keyup', code);
    for (const code of codes) if (!held.includes(code)) press('keydown', code);
    held = codes;
  };
  const frame = (ms = 1000 / 60) => {
    now += ms;
    const batch = waiting;
    waiting = [];
    for (const callback of batch) callback(now);
  };
  /** 네모를 그리며 돈다. 보스가 멀면 그쪽으로 간다. */
  const steer = (run) => {
    const boss = run.enemies.find((enemy) => enemy.rank === 'boss');
    const chest = run.pickups.find((pickup) => pickup.kind === 'chest');
    const goal = chest ?? boss;
    if (goal && Math.hypot(goal.x - run.player.x, goal.y - run.player.y) > (chest ? 5 : 160)) {
      const codes = [];
      if (Math.abs(goal.x - run.player.x) > 6) codes.push(goal.x > run.player.x ? 'KeyD' : 'KeyA');
      if (Math.abs(goal.y - run.player.y) > 6) codes.push(goal.y > run.player.y ? 'KeyS' : 'KeyW');
      return codes;
    }
    return [['KeyD', 'KeyS', 'KeyA', 'KeyW'][Math.floor(run.time / 0.65) % 4]];
  };
  const screen = () => document.getElementById('stage').dataset.screen;
  window.drive = {
    screen,
    hold,
    frame,
    /** 판의 시계가 until초가 되거나 stop이 참이 될 때까지 */
    play(until, stop = '') {
      const done = stop ? new Function('run', `return ${stop}`) : () => false;
      blind = true;
      for (let count = 0; count < 4000; count += 1) {
        const run = window.marginRun();
        if (!run || screen() === 'result' || run.time >= until || done(run)) {
          blind = false;
          frame();
          return true;
        }
        run.player.invulnerable = 1;
        // 다 키우면 카드가 두 장뿐이다.
        if (screen() === 'choice') {
          press('keydown', `Digit${1 + (run.player.level % (run.choices?.length ?? 1))}`);
        } else hold(steer(run));
        // 게임이 한 번에 따라잡는 최대치(0.1초 = 6틱). 그리는 횟수를 줄여 빨리 본다.
        frame(100);
      }
      return false;
    },
  };
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('console', (message) => {
  if (['error', 'warning'].includes(message.type())) errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(String(error)));
await page.addInitScript(takeClock);

const checks = [];
function check(name, passed, detail = '') {
  checks.push(passed);
  console.log(`${passed ? '통과' : '실패'}  ${name}${detail ? ` (${detail})` : ''}`);
}

const frames = (count) =>
  page.evaluate((n) => {
    for (let index = 0; index < n; index += 1) window.drive.frame();
  }, count);
/** page.screenshot은 화면 갱신을 기다리므로 멈춘 시계를 앞뒤로 한 번씩 돌려 준다. */
const shoot = (name) => page.screenshot({ path: `${shots}/${name}.png` });
const screen = () => page.evaluate(() => window.drive.screen());
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('margin.v1') ?? 'null'));
async function press(...keys) {
  for (const key of keys) {
    await page.keyboard.press(key);
    await frames(2);
  }
}
async function play(until, stop) {
  while (!(await page.evaluate(([time, when]) => window.drive.play(time, when), [until, stop])));
  await page.evaluate(() => window.drive.hold([]));
}
/** 카드가 떠 있으면 골라서 전투로 돌아온다. */
async function settle() {
  for (let count = 0; count < 200 && (await screen()) !== 'play'; count += 1) {
    await press('1');
    await frames(20);
  }
}
const run = (read) =>
  page.evaluate(`(() => { const run = window.marginRun(); return ${read}; })()`);

await page.goto(`${pathToFileURL(resolve('deploy/index.html')).href}#debug`);
await frames(2);
check('제목 화면', (await screen()) === 'title');
await shoot('01-title');
await press('Enter');
await shoot('02-select');
await press('s', 'Enter');
check('잠긴 캐릭터로는 시작되지 않는다', (await screen()) === 'select');
await press('w', 'Enter');
check('전투 시작', (await screen()) === 'play');
await frames(60);
check('움직이기 전에는 시간이 멈춰 있다', (await run('run.time')) === 0);

await play(999, "run.status === 'choosing' && run.player.level >= 4");
await frames(60);
check('레벨업 카드', (await screen()) === 'choice');
await shoot('03-choice');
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
check('F9: 시간이 멈춘다', (await run('run.time')) === before);
await page.keyboard.press('F9');
await frames(2);
check('F9를 다시 누르면 일시정지로 돌아온다', (await screen()) === 'pause');
await shoot('06-pause');

/** 이벤트는 다음 틱에 비워지므로 저장하지 않는다. */
const snapshot = () => run('JSON.stringify({ ...run, events: [] })');
await press('Escape');
await play((await run('run.time')) + 0.5);
await settle();
const left = await snapshot();
await page.reload();
await frames(2);
const label = await page.evaluate(() => document.activeElement.textContent);
await shoot('06-resume');
check('새로고침하면 이어하기가 첫 선택이다', label.startsWith('이어하기'), label);
await press('d', 'Enter');
await shoot('06-discard');
check('새로 시작은 한 번 확인한다', (await screen()) === 'discard');
await press('Escape', 'Enter');
check('이어하면 일시정지로 열린다', (await screen()) === 'pause');
check('멈춘 그대로다', (await snapshot()) === left);
await press('Escape');
check('계속하면 전투로 돌아온다', (await screen()) === 'play');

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
await shoot('10-result');
const first = await saved();
check(
  '골드 · 보스 · 승리가 저장된다',
  first.gold > 0 && first.bosses.length === 3 && first.records.wins === 1,
  `골드 ${first.gold}`,
);
console.log(
  `  레벨 ${await run('run.player.level')} · 처치 ${await run('run.stats.kills')} · 올가미 ${await run('run.stats.loops')}번`,
);

await press('d', 'd', 'Enter');
check('결과에서 영구 강화로', (await screen()) === 'upgrade');
await press('Enter');
await shoot('11-upgrade');
const second = await saved();
check(
  '구매하면 골드가 줄고 레벨이 오른다',
  second.gold === first.gold - 100 && second.upgrades.paper === 1,
);

await page.reload();
await frames(2);
const focused = () => page.evaluate(() => document.activeElement.textContent);
await press('d', 'd', 'Enter');
await shoot('12-stamps');
check('도장첩이 열린다', (await screen()) === 'stamps');
await press('Escape');
await press('d', 'd', 'd', 'Enter', 's', 's', 's', 's', 's');
await shoot('12-settings');
check('설정에 선 색 줄이 있다', (await focused()).includes('선 색'), await focused());
await press('Escape', 'Enter');
await press('d');
check('이긴 캐릭터는 좌우로 덧칠을 고른다', (await focused()).includes('덧칠 1'), await focused());
await shoot('12-unlocked');
await press('a', 's', 'Enter');
check(
  '새로고침 뒤에도 풀린 제도사로 시작한다',
  (await run('run.config.characterId')) === 'drafter',
);
check('산 강화가 판에 적용된다', (await run('run.player.maxHp')) === 108);
await play(3);
await press('Escape', 'd', 'd', 'Enter');
check('포기하면 결과가 나온다', (await screen()) === 'result');
await press('Enter');
check('Enter로 바로 다시 시작한다', (await screen()) === 'play' && (await run('run.time')) === 0);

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

check('콘솔 오류 없음', errors.length === 0, errors.slice(0, 5).join(' / '));
await browser.close();
if (checks.includes(false)) process.exitCode = 1;
