/**
 * 봇 자동 플레이. 화면 없이 규칙만 돌려 균형을 본다. 판마다 일꾼을 나눠 동시에 돌린다.
 *   npm run sim -- [판 수=12] [최대 분=20] [loop|kite|both] [god] [meta] [tier=0]
 *   npm run sim -- weapons      무기마다 하나만 들었을 때의 힘(레벨 1 · 3 · 5 · 완성형)
 *   npm run sim -- wraps        보스와 단둘이 두고 감싸기가 얼마나 되는지(손의 솜씨마다)
 *
 * god   점검용 무적. 최종 보스까지 오류 없이 가는지, 레벨 곡선이 어떤지 본다.
 * meta  영구 강화를 모두 끝까지 올리고 시작한다.
 * tier  덧칠 단계(예: tier=3).
 * with  이 도구를 Lv3(먹지는 Lv2)으로 들고 시작한다(예: with=echo).
 */
import { BOSSES } from '../src/data/bosses.ts';
import { META } from '../src/data/meta.ts';
import { WEAPONS } from '../src/data/weapons.ts';
import type { Branch, DamageSource, PassiveId } from '../src/sim/types.ts';
import type { BenchSpec } from './sim/bench.ts';
import type { BotKind } from './sim/bot.ts';
import type { DrillResult } from './sim/drill.ts';
import type { PlaySpec, Report } from './sim/play.ts';
import { benchAll, drillAll, playAll } from './sim/pool.ts';
import { HANDS } from './sim/wrapping.ts';

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  if (sorted.length === 0) return NaN;
  return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle) - 1]) / 2;
}

const percent = (value: number) => `${(100 * value).toFixed(0)}%`;

/** 판마다 한 줄 */
function line(report: Report): string {
  const { spec, character, status, minutes, level, bosses, build } = report;
  const felled = Object.entries(bosses).map(([id, time]) => `${id} ${time.toFixed(0)}초`);
  return (
    `  ${character.padEnd(9)} 시드 ${String(spec.seed).padStart(2)} · ${status.padEnd(7)}` +
    ` ${minutes.toFixed(1).padStart(4)}분 · Lv${String(level).padStart(2)}` +
    ` · 올가미 ${percent(report.loopKills / Math.max(1, report.kills)).padStart(3)}` +
    ` · ${felled.join(', ') || '보스 없음'} · ${build}`
  );
}

/** 무기마다 들고 있던 1분 동안 준 피해를, 같은 판의 무기 평균으로 나눈 값의 중앙값 */
function weaponShares(reports: readonly Report[]): string {
  const rates = new Map<string, number[]>();
  for (const { damage, held } of reports) {
    const ids = (Object.keys(held) as DamageSource[]).filter((id) => (held[id] ?? 0) > 1);
    const rate = (id: DamageSource) => (damage[id] ?? 0) / (held[id] ?? 1);
    const mean = ids.reduce((sum, id) => sum + rate(id), 0) / Math.max(1, ids.length);
    for (const id of ids) rates.set(id, [...(rates.get(id) ?? []), rate(id) / mean]);
  }
  // 아무도 들지 않은 무기는 잴 것이 없다.
  const cell = (values?: readonly number[]) => (values ? median(values).toFixed(2) : '-');
  return WEAPONS.map(({ id }) => `${id} ${cell(rates.get(id))}`).join(' · ');
}

function summarize(bot: BotKind, reports: readonly Report[]): void {
  const middle = (pick: (report: Report) => number) => median(reports.map(pick));
  const won = reports.filter(({ status }) => status === 'won');
  const minutes = reports.map((report) => report.minutes);
  const share = ({ damage }: Report) => {
    const total = Object.values(damage).reduce((sum, value) => sum + value, 0);
    return (damage.loop ?? 0) / Math.max(1, total);
  };
  console.log(
    `${bot} 중앙값: ${middle((report) => report.minutes).toFixed(1)}분` +
      ` (${Math.min(...minutes).toFixed(1)} ~ ${Math.max(...minutes).toFixed(1)})` +
      ` · 레벨 ${middle((report) => report.level)}` +
      ` · 클리어 ${won.length}/${reports.length}` +
      ` · 처치 ${middle((report) => report.kills).toFixed(0)}` +
      ` · 올가미 ${middle((report) => report.loops)}회` +
      ` · 처치 중 올가미 ${percent(middle((report) => report.loopKills / Math.max(1, report.kills)))}` +
      ` · 피해 중 올가미 ${percent(middle(share))}` +
      ` · 한 번 최고 ${middle((report) => report.loopBest)}` +
      ` · 맞은 횟수/분 ${middle((report) => report.hurts / report.minutes).toFixed(1)}` +
      ` · 가장 많은 적 ${Math.max(...reports.map(({ peak }) => peak))}`,
  );
  const at = [1, 2, 3, 5, 7, 10, 12, 15].map((minute) => {
    const levels = reports.flatMap(({ levels }) => levels[minute] ?? []);
    return levels.length > 0 ? `${minute}분 ${median(levels)}` : '';
  });
  console.log(`  레벨 곡선(살아 있는 판): ${at.filter(Boolean).join(' · ')}`);
  const bosses = (['crumple', 'spill', 'shredder'] as const).map((id) => {
    const times = reports.flatMap((report) => report.bosses[id] ?? []);
    return `${id} ${times.length}판 ${times.length > 0 ? median(times).toFixed(0) : '-'}초`;
  });
  console.log(`  보스 처치: ${bosses.join(' · ')}`);
  const wraps = (['unfold', 'wipe', 'jam'] as const).map(
    (id) => `${id} ${reports.reduce((sum, report) => sum + (report.wraps[id] ?? 0), 0)}번`,
  );
  console.log(`  감싸기(모든 판 합): ${wraps.join(' · ')}`);
  console.log(`  들고 있던 시간당 피해(그 판 평균 = 1): ${weaponShares(reports)}`);
}

/** 레벨과 그 레벨쯤의 시각 */
const STAGES: readonly { level: number; branch: Branch | null; minute: number }[] = [
  { level: 1, branch: null, minute: 1 },
  { level: 3, branch: null, minute: 4 },
  { level: 5, branch: null, minute: 7 },
  { level: 5, branch: 'A', minute: 10 },
  { level: 5, branch: 'B', minute: 10 },
];
const BENCH_SEEDS = 4;
const DRILL_SEEDS = 8;

async function weapons(): Promise<void> {
  const specs = WEAPONS.flatMap(({ id }) =>
    STAGES.flatMap(({ level, branch, minute }) =>
      Array.from({ length: BENCH_SEEDS }, (_, seed): BenchSpec => ({
        weapon: id,
        level,
        evolution: branch,
        minute,
        seconds: 60,
        seed: seed + 1,
      })),
    ),
  );
  const results = await benchAll(specs);
  const dps = (id: string, stage: (typeof STAGES)[number]) => {
    const mine = results.filter(
      ({ spec }) =>
        spec.weapon === id && spec.level === stage.level && spec.evolution === stage.branch,
    );
    return mine.reduce((sum, result) => sum + result.dps, 0) / mine.length;
  };
  // 완성형 열여섯은 서로 견준다.
  const evolved = STAGES.filter((stage) => stage.branch !== null);
  const base = STAGES.map((stage) => {
    const pool = stage.branch ? evolved : [stage];
    return median(pool.flatMap((item) => WEAPONS.map(({ id }) => dps(id, item))));
  });
  console.log('무기 하나만 들었을 때 초당 피해(중앙값의 몇 배)');
  for (const { id } of WEAPONS) {
    const cells = STAGES.map((stage, index) => {
      const value = dps(id, stage);
      const name = stage.branch ?? `Lv${stage.level}`;
      return `${name} ${value.toFixed(0).padStart(4)} (${(value / base[index]).toFixed(2)})`;
    });
    console.log(`  ${id.padEnd(8)} ${cells.join(' · ')}`);
  }
}

/** 감쌀 수 있던 순간 가운데 실제로 감싼 것. 손이 서툴러도 되는 규칙인지 본다. */
async function wraps(args: readonly string[]): Promise<void> {
  const all = BOSSES.map(({ id }) => id);
  const bosses = all.filter(
    (id) => args.includes(id) || !all.some((other) => args.includes(other)),
  );
  const hands = Object.keys(HANDS) as (keyof typeof HANDS)[];
  const specs = bosses.flatMap((id) =>
    hands.flatMap((hand) =>
      Array.from({ length: DRILL_SEEDS }, (_, seed) => ({ boss: id, hand, seconds: 120, seed })),
    ),
  );
  const results = await drillAll(specs);
  console.log('감쌀 수 있던 순간 가운데 감싼 비율(2분 동안 맞은 횟수)');
  for (const id of bosses) {
    const cells = hands.map((hand) => {
      const mine = results.filter(({ spec }) => spec.boss === id && spec.hand === hand);
      const sum = (pick: (result: DrillResult) => number) =>
        mine.reduce((total, result) => total + pick(result), 0);
      const [wrapped, open] = [sum((result) => result.wrapped), sum((result) => result.open)];
      const hurts = (sum((result) => result.hurts) / mine.length).toFixed(1);
      return `${hand} ${wrapped}/${open} ${percent(wrapped / Math.max(1, open))} (${hurts})`;
    });
    console.log(`  ${id.padEnd(8)} ${cells.join(' · ')}`);
  }
}

async function runs(args: readonly string[]): Promise<void> {
  const numbers = args.filter((arg) => /^\d+$/.test(arg)).map(Number);
  const [count = 12, minutes = 20] = numbers;
  const bots = (['loop', 'kite'] as const).filter(
    (bot) => args.includes(bot) || !args.some((arg) => arg === 'loop' || arg === 'kite'),
  );
  const option = (name: string) =>
    args.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
  const full = Object.fromEntries(META.map((item) => [item.id, item.maxLevel]));
  const specs = bots.flatMap((bot) =>
    Array.from({ length: count }, (_, index): PlaySpec => ({
      seed: index + 1,
      bot,
      minutes,
      god: args.includes('god'),
      meta: args.includes('meta') ? full : {},
      tier: Number(option('tier') ?? 0),
      gift: (option('with') ?? null) as PassiveId | null,
    })),
  );
  const reports = await playAll(specs);
  for (const bot of bots) {
    const mine = reports.filter(({ spec }) => spec.bot === bot);
    if (args.includes('each') || count <= 12) mine.forEach((report) => console.log(line(report)));
    summarize(bot, mine);
  }
}

const args = process.argv.slice(2);
if (args.includes('weapons')) await weapons();
else if (args.includes('wraps')) await wraps(args);
else await runs(args);
