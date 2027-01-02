/** 봇 판들의 결과를 글로: 판마다 한 줄, 봇마다 중앙값. */
import { ITEMS } from '../../src/data/items.ts';
import { stageData } from '../../src/data/stages/index.ts';
import { WEAPONS } from '../../src/data/weapons.ts';
import type { DamageSource } from '../../src/sim/types.ts';
import type { BotKind } from './bot.ts';
import { median, percent } from './numbers.ts';
import type { Report } from './play.ts';

/** 판마다 한 줄 */
export function line(report: Report): string {
  const { spec, character, status, minutes, level, bosses, build } = report;
  const felled = Object.entries(bosses).map(([id, time]) => `${id} ${time.toFixed(0)}초`);
  return (
    `  ${character.padEnd(9)} 시드 ${String(spec.seed).padStart(2)} · ${status.padEnd(7)}` +
    ` ${minutes.toFixed(1).padStart(4)}분 · Lv${String(level).padStart(2)}` +
    ` · 올가미 ${percent(report.loopKills / Math.max(1, report.kills)).padStart(3)}` +
    ` · ${felled.join(', ') || '보스 없음'} · ${build}`
  );
}

/** 모든 판을 합쳐 무엇에게 얼마나 맞았는가. 많은 것부터 */
function hurtShares(reports: readonly Report[]): string {
  const counts = new Map<string, number>();
  for (const { hurtBy } of reports) {
    for (const [foe, count] of Object.entries(hurtBy)) {
      counts.set(foe, (counts.get(foe) ?? 0) + count);
    }
  }
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  const shares = [...counts].sort((a, b) => b[1] - a[1]);
  return shares.map(([foe, count]) => `${foe} ${percent(count / total)}`).join(' · ');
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

/** 구간마다 모든 판의 처치를 합쳐 올가미의 몫을 낸다. */
function spanShares(reports: readonly Report[]): string {
  return ['0–5분', '5–10분', '10분 뒤']
    .map((name, index) => {
      const sum = (key: 'kills' | 'loopKills') =>
        reports.reduce((total, { spans }) => total + (spans[index]?.[key] ?? 0), 0);
      return `${name} ${percent(sum('loopKills') / Math.max(1, sum('kills')))}`;
    })
    .join(' · ');
}

export function summarize(bot: BotKind, reports: readonly Report[]): void {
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
  console.log(`  구간별 올가미 처치 몫: ${spanShares(reports)}`);
  const at = [1, 2, 3, 5, 7, 10, 12, 15].map((minute) => {
    const levels = reports.flatMap(({ levels }) => levels[minute] ?? []);
    return levels.length > 0 ? `${minute}분 ${median(levels)}` : '';
  });
  console.log(`  레벨 곡선(살아 있는 판): ${at.filter(Boolean).join(' · ')}`);
  const { events } = stageData(reports[0].spec.stage);
  const ids = events.flatMap((event) => (event.type === 'boss' ? [event.boss] : []));
  const bosses = ids.map((id) => {
    const times = reports.flatMap((report) => report.bosses[id] ?? []);
    return `${id} ${times.length}판 ${times.length > 0 ? median(times).toFixed(0) : '-'}초`;
  });
  console.log(`  보스 처치: ${bosses.join(' · ')}`);
  const last = ({ grid: 'jam', staff: 'halt', manuscript: 'cap' } as const)[reports[0].spec.stage];
  const wraps = (['unfold', 'wipe', last] as const).map(
    (id) => `${id} ${reports.reduce((sum, report) => sum + (report.wraps[id] ?? 0), 0)}번`,
  );
  console.log(`  감싸기(모든 판 합): ${wraps.join(' · ')}`);
  const total = (pick: (report: Report) => number) =>
    reports.reduce((sum, report) => sum + pick(report), 0);
  const found = ITEMS.map(({ id, name }) => `${name} ${total((report) => report.items[id] ?? 0)}`);
  console.log(
    `  낙서 상자(모든 판 합): 놓임 ${total(({ boxes }) => boxes.drop)} ·` +
      ` 열림 ${total(({ boxes }) => boxes.open)} · 주운 것 ${found.join(' · ')}`,
  );
  const started = total(({ challenges }) => challenges.start);
  const solved = total(({ challenges }) => challenges.solved);
  console.log(
    `  지면 사건(모든 판 합): 시작 ${started} · 성공 ${solved}` +
      ` (${Math.round((solved / Math.max(1, started)) * 100)}%)` +
      ` · 채운 칸 / 맞춘 박 ${total(({ challenges }) => challenges.score)}`,
  );
  const missed = total(({ challenges }) => challenges.miss);
  // 틀리는 것은 맞춤법뿐이다. 그때 '맞춘' 수는 맞힌 문제다.
  if (missed > 0) console.log(`  맞춤법에서 틀린 문제: ${missed}`);
  const cuts = reports.reduce((sum, report) => sum + report.cuts, 0);
  const cutNote = cuts > 0 ? ` · 선이 끊김 ${cuts}번` : '';
  console.log(`  맞은 것(모든 판 합): ${hurtShares(reports)}${cutNote}`);
  console.log(`  들고 있던 시간당 피해(그 판 평균 = 1): ${weaponShares(reports)}`);
}
