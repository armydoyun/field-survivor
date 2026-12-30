/**
 * 빌드한 한 파일을 Chromium에서 file://로 열고 실제 키 입력으로 진행해 본다.
 *   npm run play -- [초=180] [스크린숏 폴더=test-results/play]
 *
 * 한 판이 정한 시간에 닿으면 끝난다. 죽으면 다시 시작하고, 합쳐서 세 배가 되면 그만둔다.
 * Playwright는 이 저장소의 의존성이 아니다. 설치되어 있는 환경에서만 돌린다.
 */
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const seconds = Number(process.argv[2] ?? 180);
const shots = resolve(process.argv[3] ?? 'test-results/play');
const KEYS = { right: 'd', left: 'a', up: 'w', down: 's' };
const SIDE_MS = 640;

await mkdir(shots, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('console', (message) => {
  if (['error', 'warning'].includes(message.type())) errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(String(error)));

const shoot = (name) => page.screenshot({ path: `${shots}/${name}.png` });
const screen = () => page.evaluate(() => document.getElementById('stage').dataset.screen);
const look = () =>
  page.evaluate(() => {
    const run = window.marginRun();
    if (!run) return null;
    const { player, enemies, trail, stats, time, status } = run;
    const around = (list) =>
      list
        .map((item) => [item.x - player.x, item.y - player.y])
        .filter(([x, y]) => Math.hypot(x, y) < 420);
    const [near, items] = [around(enemies), around(run.pickups)];
    const { loops, loopBest, loopKills, kills } = stats;
    const { hp, level } = player;
    const { cooldown } = trail;
    return { near, items, time, status, loops, loopBest, loopKills, kills, hp, level, cooldown };
  });

let held = [];
async function hold(...directions) {
  const next = directions.map((name) => KEYS[name]);
  for (const key of held) if (!next.includes(key)) await page.keyboard.up(key);
  for (const key of next) if (!held.includes(key)) await page.keyboard.down(key);
  held = next;
}

/** 곁에 위험이 없으면 가장 가까운 경험치를 주우러 간다. */
async function gather(items) {
  const [x, y] = items.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0] ?? [1, 0];
  await head(x, y);
}

/** 적이 가장 많은 쪽을 모서리로 하는 네모를 그린다. 고리가 닫히면 그만둔다. */
async function drawSquare(near) {
  const count = (sx, sy) => near.filter(([x, y]) => x * sx > 10 && y * sy > 10).length;
  const corners = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  const [sx, sy] = corners.sort((a, b) => count(...b) - count(...a))[0];
  const [across, back] = sx > 0 ? ['right', 'left'] : ['left', 'right'];
  const [away, home] = sy > 0 ? ['down', 'up'] : ['up', 'down'];
  const { loops } = await look();
  for (const direction of [across, away, back, home]) {
    await hold(direction);
    await page.waitForTimeout(SIDE_MS);
    const now = await look();
    if (now?.loops !== loops || now.status !== 'running') return now?.loops > loops;
  }
  return false;
}

async function flee(near) {
  const [x, y] = near.reduce(
    ([a, b], [dx, dy]) => {
      const weight = 1 / Math.max(1, dx * dx + dy * dy);
      return [a - dx * weight, b - dy * weight];
    },
    [0.0001, 0],
  );
  await head(x, y);
}

/** (x, y) 쪽으로 여덟 방향 가운데 가장 가까운 키를 잠깐 누른다. */
async function head(x, y) {
  const size = Math.hypot(x, y) || 1;
  const directions = [];
  if (Math.abs(x) > size * 0.38) directions.push(x > 0 ? 'right' : 'left');
  if (Math.abs(y) > size * 0.38) directions.push(y > 0 ? 'down' : 'up');
  await hold(...directions);
  await page.waitForTimeout(140);
}

await page.goto(`${pathToFileURL(resolve('deploy/index.html')).href}#debug`);
await shoot('1-title');
await page.keyboard.press('Enter');
await shoot('1-select');
await page.keyboard.press('Enter');

const tally = {
  played: 0,
  deaths: 0,
  loops: 0,
  loopKills: 0,
  best: 0,
  longest: 0,
  choices: 0,
  squares: 0,
};
const taken = new Set();
async function once(name) {
  if (taken.has(name)) return;
  taken.add(name);
  await shoot(name);
}

function settle(state) {
  tally.played += state.time;
  tally.longest = Math.max(tally.longest, state.time);
  tally.loops += state.loops;
  tally.loopKills += state.loopKills;
  tally.best = Math.max(tally.best, state.loopBest);
}

for (;;) {
  const state = await look();
  if (Math.max(tally.longest, state.time) >= seconds || tally.played + state.time >= seconds * 3) {
    settle(state);
    tally.last = { ...state, near: state.near.length, items: state.items.length };
    break;
  }
  const name = await screen();
  if (name === 'result') {
    await once('6-result');
    settle(state);
    tally.deaths += 1;
    await page.keyboard.press('Enter');
  } else if (name === 'choice') {
    await once('4-choice');
    tally.choices += 1;
    await page.keyboard.press(String(1 + (tally.choices % 2)));
  } else if (state.status !== 'running') {
    await page.waitForTimeout(60);
  } else {
    const close = state.near.filter(([x, y]) => Math.hypot(x, y) < 190).length;
    const touching = state.near.some(([x, y]) => Math.hypot(x, y) < 60);
    const safe = !touching && close <= 6 && state.hp > 40;
    if (safe && close >= 2 && state.cooldown === 0) {
      tally.squares += 1;
      const closed = await drawSquare(state.near);
      const after = await look();
      if (closed && after.loopKills > state.loopKills) {
        for (const part of ['a', 'b', 'c', 'd']) await once(`2-loop-${part}`);
      }
    } else if (close === 0) await gather(state.items);
    else await flee(state.near);
    if (state.time > 195) await once('5-crowd');
  }
}

await hold();
await shoot('7-end');
console.log(JSON.stringify(tally, null, 2));
console.log(
  errors.length ? `콘솔 오류 ${errors.length}개\n${errors.join('\n')}` : '콘솔 오류 없음',
);
await browser.close();
if (errors.length > 0 || tally.loops === 0) process.exitCode = 1;
