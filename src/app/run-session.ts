/** 지금 하는 판 하나: 시간을 돌리고, 일어난 일을 알리고, 저장하고, 끝나면 정산한다. 화면은 모른다. */
import type { CharacterData } from '../data/schema.ts';
import { stageData } from '../data/stages/index.ts';
import { step } from '../sim/index.ts';
import type { GameState } from '../sim/types.ts';
import type { Settlement } from '../ui/view.ts';
import type { Archive } from './archive.ts';
import { learned, markGuides } from './guides.ts';
import { recordBoss } from './payout.ts';
import { Seen } from './seen.ts';
import type { GameDeps } from './ports.ts';
import { Ticker } from './ticker.ts';
import { isUnlocked, lockedCharacters, maxTier, openStages, unlockedInks } from './unlocks.ts';

/** 하던 판을 저장하는 간격(판의 시계로 초) */
const SAVE_EVERY = 10;

export class RunSession {
  run: GameState | null = null;
  /** 끝난 판의 정산. 있으면 다시 더하지 않는다. */
  settlement: Settlement | null = null;
  /** 새 판에서 처음 움직이기를 기다리는 중. 안내문을 읽는 동안 맞지 않게 한다. */
  waiting = false;
  private readonly deps: GameDeps;
  private readonly archive: Archive;
  /** 다른 탭이 판을 이어받았을 때 부른다. */
  private readonly onTaken: () => void;
  private readonly ticker = new Ticker();
  private readonly seen: Seen;
  /** 이 판을 시작할 때 잠겨 있던 캐릭터 */
  private locked: CharacterData[] = [];
  /** 마지막으로 저장한 판의 시각 */
  private savedAt = 0;

  constructor(deps: GameDeps, archive: Archive, onTaken: () => void) {
    this.deps = deps;
    this.archive = archive;
    this.seen = new Seen(archive);
    this.onTaken = onTaken;
  }

  /** 틱 사이를 메우는 비율 */
  get alpha(): number {
    return this.ticker.alpha;
  }

  /** 새 판이나 저장된 판을 앞에 놓는다. */
  open(run: GameState): void {
    this.locked = lockedCharacters(this.archive.profile);
    this.settlement = null;
    this.run = run;
    this.ticker.reset();
    this.seen.clear();
    this.savedAt = run.time;
    this.waiting = run.time === 0 && !run.practice;
    this.deps.renderer.reset();
  }

  close(): void {
    this.run = null;
  }

  advance(state: GameState, dt: number): void {
    if (this.isWaiting()) return;
    this.ticker.advance(dt, () => {
      step(state, this.deps.readInput());
      this.publish(state);
      return state.status === 'running';
    });
    if (!state.practice) this.seen.meet(state);
    if (state.time - this.savedAt >= SAVE_EVERY) this.checkpoint(state);
  }

  /** step · choose · reroll이 남긴 일을 소리 · 그림 · 화면 · 기록에 알린다. */
  publish(state: GameState): void {
    this.deps.audio.consume(state.events, state);
    this.deps.renderer.consume(state.events, state, this.archive.profile.settings);
    this.deps.notify?.(state.events, state);
    // 연습장은 해금 · 저장에 남기지 않는다. 고리를 만들어 본 것(2걸음 통과)만 적어 두 번 말하지 않는다.
    if (state.practice) {
      if (state.practice.step === 'box') markGuides(this.archive, ['loop']);
      return;
    }
    this.seen.count(state.events);
    markGuides(this.archive, learned(state.events));
    this.react(state);
    if (state.status === 'dead' || state.status === 'won') this.settle(state, state.status);
  }

  /** 이벤트에 바로 할 일: 보스의 기록과 큰 처치의 멈칫 */
  private react(state: GameState): void {
    for (const event of state.events) {
      // 해금은 판이 끝나기를 기다리지 않고 바로 남긴다.
      const kept = !stageData(state.config.stage).hidden;
      if (kept && event.type === 'boss' && event.phase === 'down') {
        const { boss } = event;
        this.archive.update((profile) => recordBoss(profile, boss));
      }
      if (event.type === 'loop' && event.kills > 0) {
        this.ticker.freeze(event.kills);
        this.deps.pointer?.dropGoal();
      }
    }
  }

  /** 하던 판을 저장한다. 다른 탭이 이어받았으면 판을 놓고 false */
  checkpoint(state: GameState): boolean {
    if (state.practice || (state.status !== 'running' && state.status !== 'choosing')) return true;
    this.savedAt = state.time;
    if (!this.archive.keep(state)) return this.letGo();
    // 판을 적은 그때에만 더한다. 이어하면 그 뒤의 처치는 다시 하게 되므로 두 번 세지 않는다.
    this.seen.flush();
    return true;
  }

  /** 판이 끝난 그 자리에서 골드와 기록을 저장한다. 결과 화면을 기다리다 창을 닫아도 남는다. */
  settle(state: GameState, outcome: Settlement['outcome']): boolean {
    if (this.settlement) return true;
    const { profile } = this.archive;
    const { characterId, tier, stage } = state.config;
    // 이 판이 무엇을 새로 열었는지 알려면 정산하기 전의 것을 적어 둔다.
    const tierBefore = maxTier(profile, characterId, stage);
    const stagesBefore = openStages(profile).length;
    const inksBefore = unlockedInks(profile).length;
    const payout = this.archive.finish(state, outcome === 'won');
    if (!payout) return this.letGo();
    this.seen.flush();
    const { gold: earned, stamps } = payout;
    const opened = this.locked.filter((item) => isUnlocked(profile, item));
    const unlocked = opened.map((item) => item.name);
    const tierAfter = maxTier(profile, characterId, stage);
    const openedTier = tierAfter > tierBefore ? tierAfter : null;
    const inks = unlockedInks(profile)
      .slice(inksBefore)
      .map((ink) => ink.name);
    const stages = openStages(profile)
      .slice(stagesBefore)
      .map((item) => item.name);
    this.settlement = { outcome, earned, unlocked, tier, stamps, openedTier, stages, inks };
    return true;
  }

  private letGo(): false {
    this.onTaken();
    return false;
  }

  /** 기다리는 동안에는 step을 부르지 않는다. 그래서 규칙의 시간과 난수는 그대로다. */
  private isWaiting(): boolean {
    if (!this.waiting) return false;
    const { x, y } = this.deps.readInput();
    this.waiting = x === 0 && y === 0;
    return this.waiting;
  }
}
