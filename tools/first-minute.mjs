/**
 * 첫 올가미 처치와 첫 레벨업까지 걸리는 시간을 잰다. 빌드한 파일을 실제 키 입력으로 움직인다.
 *   npm run first -- [시드 수=6] [최대 초=40] [clumsy]
 *
 * 사람처럼 가까운 무리에 다가가 네모를 그리고, 재사용을 기다리는 동안 경험치를 줍는다.
 * clumsy는 3초 동안 가만히 있다가 시작하고, 변마다 누르는 시간이 ±25% 어긋난다.
 * 시간은 판의 시계(state.time) 기준이라 레벨업 화면이나 컴퓨터 빠르기에 영향받지 않는다.
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const seeds = Number(process.argv[2] ?? 6);
const limit = Number(process.argv[3] ?? 40);
const clumsy = process.argv[4] === 'clumsy';
const GAME = `${pathToFileURL(resolve('deploy/index.html')).href}#debug`;
/** 한 변을 그리는 시간(125px) */
const SIDE_MS = 625;
/** 무리 가운데가 이만큼 가까워지면 그리기 시작한다. */
const START_GAP = 150;

/** 시드마다 정해진 어긋남(1 ± 0.25) */
function createSlip(seed) {
  let turn = seed * 7919;
  return () => {
    if (!clumsy) return 1;
    turn = (turn * 48271 + 11) % 2147483647;
    return 0.75 + 0.5 * (turn / 2147483647);
  };
}

/** 브라우저 안에서 매 프레임 첫 순간들을 적어 둔다. */
function watch(seed) {
  Date.now = () => seed;
  window.firsts = { loopKill: null, levelUp: null, kill: null };
  const note = () => {
    const run = window.marginRun?.();
    if (run) {
      if (run.stats.kills > 0) window.firsts.kill ??= run.time;
      if (run.stats.loopKills > 0) window.firsts.loopKill ??= run.time;
      if (run.player.level > 1) window.firsts.levelUp ??= run.time;
    }
    requestAnimationFrame(note);
  };
  requestAnimationFrame(note);
}

function look() {
  const run = window.marginRun();
  const { player, enemies, pickups, trail, stats, time, status } = run;
  const offset = (item) => [item.x - player.x, item.y - player.y];
  const byGap = (a, b) => Math.hypot(...a) - Math.hypot(...b);
  const foes = enemies.map(offset).sort(byGap);
  const pack = foes.filter(([x, y]) => Math.hypot(x - foes[0][0], y - foes[0][1]) < 110);
  const middle = [0, 1].map((axis) => pack.reduce((sum, at) => sum + at[axis] / pack.length, 0));
  const item = pickups.map(offset).sort(byGap)[0] ?? null;
  const { screen } = document.getElementById('stage').dataset;
  const { kills, loops, loopKills } = stats;
  const { cooldown } = trail;
  const nearest = foes[0] ? Math.hypot(...foes[0]) : Infinity;
  return {
    pack: foes[0] ? middle : null,
    nearest,
    item,
    cooldown,
    time,
    status,
    screen,
    kills,
    loops,
    loopKills,
    firsts: window.firsts,
  };
}

function createHands(page, slip) {
  let held = [];
  async function hold(keys) {
    for (const key of held) if (!keys.includes(key)) await page.keyboard.up(key);
    for (const key of keys) if (!held.includes(key)) await page.keyboard.down(key);
    held = keys;
  }
  return {
    hold,
    /** 여덟 방향 가운데 (x, y)에 가장 가까운 쪽으로 잠깐 간다. */
    async head([x, y]) {
      const size = Math.hypot(x, y) || 1;
      const keys = [];
      if (Math.abs(x) > size * 0.38) keys.push(x > 0 ? 'd' : 'a');
      if (Math.abs(y) > size * 0.38) keys.push(y > 0 ? 's' : 'w');
      await hold(keys);
      await page.waitForTimeout(80);
    },
    /** 무리 쪽 모서리로 네모를 그린다. 닫히거나 화면이 바뀌면 그만둔다. */
    async square([x, y]) {
      const [across, back] = x > 0 ? ['d', 'a'] : ['a', 'd'];
      const [away, home] = y > 0 ? ['s', 'w'] : ['w', 's'];
      const wide = Math.abs(x) > Math.abs(y);
      const legs = wide ? [away, across, home, back] : [across, away, back, home];
      for (const key of legs) {
        await hold([key]);
        await page.waitForTimeout(SIDE_MS * slip());
        const now = await page.evaluate(look);
        if (now.cooldown > 0 || now.screen !== 'play') return;
      }
    },
  };
}

async function measure(browser, seed) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.addInitScript(watch, seed);
  await page.goto(GAME);
  await page.keyboard.press('Enter');
  const hands = createHands(page, createSlip(seed));
  if (clumsy) await page.waitForTimeout(3000);
  for (;;) {
    const now = await page.evaluate(look);
    const done = now.firsts.levelUp !== null && now.firsts.loopKill !== null;
    if (done || now.time >= limit || now.status === 'dead') {
      await page.close();
      return { seed, ...now.firsts, end: now, errors };
    }
    if (now.screen === 'choice') await page.keyboard.press('1');
    else if (now.pack && now.cooldown === 0 && now.nearest > 30) {
      if (Math.hypot(...now.pack) < START_GAP) await hands.square(now.pack);
      else await hands.head(now.pack);
    } else if (now.nearest < 45) await hands.head(now.pack.map((part) => -part));
    else await hands.head(now.item ?? [1, 0]);
  }
}

const browser = await chromium.launch();
const results = [];
// 한꺼번에 많이 띄우면 프레임이 밀려 조작이 늦어진다.
for (let start = 1; start <= seeds; start += 3) {
  const batch = [start, start + 1, start + 2].filter((seed) => seed <= seeds);
  results.push(...(await Promise.all(batch.map((seed) => measure(browser, seed)))));
}
await browser.close();

const show = (value) => (value === null ? '없음' : `${value.toFixed(1)}초`);
for (const { seed, loopKill, levelUp, kill, end, errors } of results) {
  console.log(
    `시드 ${seed}: 첫 처치 ${show(kill)} · 첫 올가미 처치 ${show(loopKill)} · 첫 레벨업 ${show(levelUp)}` +
      ` (처치 ${end.kills}, 올가미 ${end.loops}번에 ${end.loopKills})${errors.join(' ')}`,
  );
}
const within = (key, goal) =>
  results.filter((result) => result[key] !== null && result[key] <= goal).length;
console.log(`올가미 처치 15초 안 ${within('loopKill', 15)}/${seeds}`);
console.log(`레벨업 20초 안 ${within('levelUp', 20)}/${seeds}`);
