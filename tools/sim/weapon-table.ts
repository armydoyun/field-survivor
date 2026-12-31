/** 무기마다 하나만 들었을 때의 힘을 레벨 · 완성형별 표로 낸다. */
import { WEAPONS } from '../../src/data/weapons.ts';
import type { Branch } from '../../src/sim/types.ts';
import type { BenchSpec } from './bench.ts';
import { median } from './numbers.ts';
import { benchAll } from './pool.ts';

/** 레벨과 그 레벨쯤의 시각 */
const STAGES: readonly { level: number; branch: Branch | null; minute: number }[] = [
  { level: 1, branch: null, minute: 1 },
  { level: 3, branch: null, minute: 4 },
  { level: 5, branch: null, minute: 7 },
  { level: 5, branch: 'A', minute: 10 },
  { level: 5, branch: 'B', minute: 10 },
];
const BENCH_SEEDS = 4;

export async function weapons(): Promise<void> {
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
