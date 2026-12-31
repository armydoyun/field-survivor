/** 여러 판을 일꾼(worker)에 나눠 동시에 돌린다. 결과의 순서는 부탁한 순서와 같다. */
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { bench } from './bench.ts';
import type { BenchResult, BenchSpec } from './bench.ts';
import { drill } from './drill.ts';
import type { DrillResult, DrillSpec } from './drill.ts';
import { play } from './play.ts';
import type { PlaySpec, Report } from './play.ts';

type Job =
  | { kind: 'play'; spec: PlaySpec }
  | { kind: 'bench'; spec: BenchSpec }
  | { kind: 'drill'; spec: DrillSpec };

function run(job: Job): Report | BenchResult | DrillResult {
  if (job.kind === 'play') return play(job.spec);
  return job.kind === 'bench' ? bench(job.spec) : drill(job.spec);
}

if (!isMainThread) {
  parentPort?.on('message', (job: Job) => {
    parentPort?.postMessage(run(job));
  });
}

async function runAll<T>(jobs: readonly Job[]): Promise<T[]> {
  const results: T[] = [];
  let next = 0;
  const work = () =>
    new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url));
      let index = -1;
      const give = () => {
        index = next;
        next += 1;
        if (index < jobs.length) worker.postMessage(jobs[index]);
        else void worker.terminate().then(() => resolve());
      };
      worker.on('error', reject);
      worker.on('message', (result: T) => {
        results[index] = result;
        give();
      });
      give();
    });
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, work));
  return results;
}

export function playAll(specs: readonly PlaySpec[]): Promise<Report[]> {
  return runAll(specs.map((spec) => ({ kind: 'play', spec })));
}

export function benchAll(specs: readonly BenchSpec[]): Promise<BenchResult[]> {
  return runAll(specs.map((spec) => ({ kind: 'bench', spec })));
}

export function drillAll(specs: readonly DrillSpec[]): Promise<DrillResult[]> {
  return runAll(specs.map((spec) => ({ kind: 'drill', spec })));
}
