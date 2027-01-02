/**
 * 봇 자동 플레이. 화면 없이 규칙만 돌려 균형을 본다. 판마다 일꾼을 나눠 동시에 돌린다.
 *   npm run sim -- [판 수=12] [최대 분=20] [loop|kite|both] [god] [meta] [tier=0] [stage=grid] [char=]
 *   npm run sim -- weapons      무기마다 하나만 들었을 때의 힘(레벨 1 · 3 · 5 · 완성형)
 *   npm run sim -- wraps        보스와 단둘이 두고 감싸기가 얼마나 되는지(손의 솜씨마다)
 *
 * god   점검용 무적. 최종 보스까지 오류 없이 가는지, 레벨 곡선이 어떤지 본다.
 * meta  영구 강화를 모두 끝까지 올리고 시작한다.
 * tier  덧칠 단계(예: tier=3).
 * stage 지면(grid 모눈 · staff 오선지 · manuscript 원고지). 예: stage=staff
 * char  모든 판을 이 캐릭터로(예: char=drafter). 없으면 시드마다 돌아가며 고른다.
 * with  이 도구를 Lv3(먹지는 Lv2)으로 들고 시작한다(예: with=echo).
 * arm   이 무기를 시작 무기에 더해 Lv3으로 들고 시작한다(예: arm=tape).
 */
import { characterData } from '../src/data/characters.ts';
import { META } from '../src/data/meta.ts';
import { stageData } from '../src/data/stages/index.ts';
import type { CharacterId, PassiveId, StageId, WeaponId } from '../src/sim/types.ts';
import type { PlaySpec } from './sim/play.ts';
import { playAll } from './sim/pool.ts';
import { line, summarize } from './sim/report.ts';
import { weapons } from './sim/weapon-table.ts';
import { wraps } from './sim/wrap-table.ts';

async function runs(args: readonly string[]): Promise<void> {
  const numbers = args.filter((arg) => /^\d+$/.test(arg)).map(Number);
  const [count = 12, minutes = 20] = numbers;
  const bots = (['loop', 'kite'] as const).filter(
    (bot) => args.includes(bot) || !args.some((arg) => arg === 'loop' || arg === 'kite'),
  );
  const option = (name: string) =>
    args.find((arg) => arg.startsWith(`${name}=`))?.slice(name.length + 1);
  const stage = stageData((option('stage') ?? 'grid') as StageId).id;
  const picked = option('char') as CharacterId | undefined;
  const character = picked ? characterData(picked).id : null;
  const full = Object.fromEntries(META.map((item) => [item.id, item.maxLevel]));
  const specs = bots.flatMap((bot) =>
    Array.from({ length: count }, (_, index): PlaySpec => ({
      seed: index + 1,
      bot,
      minutes,
      god: args.includes('god'),
      meta: args.includes('meta') ? full : {},
      tier: Number(option('tier') ?? 0),
      stage,
      gift: (option('with') ?? null) as PassiveId | null,
      arm: (option('arm') ?? null) as WeaponId | null,
      character,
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
