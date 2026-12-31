/** 보스마다, 손의 솜씨마다 감싸기가 얼마나 되는지 표로 낸다. */
import { BOSSES } from '../../src/data/bosses.ts';
import type { DrillResult } from './drill.ts';
import { percent } from './numbers.ts';
import { drillAll } from './pool.ts';
import { HANDS } from './wrapping.ts';

const DRILL_SEEDS = 8;

/** 감쌀 수 있던 순간 가운데 실제로 감싼 것. 손이 서툴러도 되는 규칙인지 본다. */
export async function wraps(args: readonly string[]): Promise<void> {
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
