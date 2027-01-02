/**
 * 기록과 하던 판을 지키는 곳. 저장된 것은 여기서만 바꾼다.
 *
 * 두 탭이 같은 저장을 본다. 그래서
 * - 기록을 바꿀 때마다 먼저 다시 읽어, 다른 탭이 번 골드를 옛 값으로 덮지 않는다.
 * - 판마다 id를 두고, 골드를 준 id를 골드와 같은 글에 적는다. 같은 판은 한 번만 받는다.
 * - 판을 이어받은 탭이 주인이 된다. 먼저 하던 탭은 다음 저장 때 알아채고 판을 놓는다.
 */
import type { GameState } from '../sim/types.ts';
import { stageData } from '../data/stages/index.ts';
import { recordRun } from './payout.ts';
import type { Payout, RunSummary } from './payout.ts';
import type { Profile } from './profile.ts';
import { decodeRun, encodeRun, summarize } from './saved-run.ts';
import type { SavedRun } from './saved-run.ts';
import type { SaveStore } from './storage.ts';

function token(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export class Archive {
  readonly profile: Profile;
  private readonly store: SaveStore;
  /** 이 탭 */
  private readonly owner = token();
  /** 지금 하는 판 */
  private runId = '';

  constructor(store: SaveStore) {
    this.store = store;
    this.profile = store.load();
  }

  get persistent(): boolean {
    return this.store.persistent;
  }

  /** 다른 탭의 골드 · 해금 · 도장을 받아들인다. 설정은 이 탭의 것을 지킨다(소리가 저절로 켜지지 않게). */
  refresh(): void {
    const { settings } = this.profile;
    Object.assign(this.profile, this.store.reload(), { settings });
  }

  update<T>(change: (profile: Profile) => T): T {
    this.refresh();
    const result = change(this.profile);
    this.store.save(this.profile);
    return result;
  }

  /** 저장된 판. 이미 끝난 판이 남아 있으면 치운다. */
  saved(): SavedRun | null {
    const raw = this.store.readRun();
    if (raw === null) return null;
    this.refresh();
    const run = decodeRun(raw);
    if (run && !this.profile.settled.includes(run.id)) return run;
    this.store.clearRun();
    return null;
  }

  /** 새 판을 시작한다. 저장은 처음 움직인 뒤부터 한다. */
  begin(): void {
    this.runId = token();
  }

  /** 규칙이 바뀌어 이어할 수 없는 판이 있으면 접고, 받은 골드를 돌려준다. */
  refundUnusable(): number | null {
    const run = this.saved();
    if (!run || run.state) return null;
    return this.discard(run)?.gold ?? null;
  }

  /** 저장된 판을 이 탭이 이어받는다. */
  adopt(run: SavedRun, state: Readonly<GameState>): void {
    this.runId = run.id;
    this.store.writeRun(encodeRun(run.id, this.owner, state));
  }

  /** 하던 판을 적어 둔다. 다른 탭이 이어받았거나 끝냈으면 적지 않고 false */
  keep(state: Readonly<GameState>): boolean {
    if (this.isLost()) return false;
    if (state.time > 0 && !stageData(state.config.stage).hidden) {
      this.store.writeRun(encodeRun(this.runId, this.owner, state));
    }
    return true;
  }

  /** 끝난 판을 정산한다. 다른 탭이 이어받았거나 끝냈으면 null */
  finish(state: Readonly<GameState>, won: boolean): Payout | null {
    if (this.isLost()) return null;
    // 공개 전의 지면은 골드도 기록도 남기지 않는다.
    if (stageData(state.config.stage).hidden) return { gold: 0, stamps: [] };
    return this.pay(this.runId, summarize(state), won);
  }

  /** 저장된 판을 접는다. 포기와 같아서 거기까지의 골드를 받는다. */
  discard(run: SavedRun): Payout | null {
    return this.pay(run.id, run.summary, false);
  }

  private isLost(): boolean {
    const run = this.saved();
    if (this.profile.settled.includes(this.runId)) return true;
    return run !== null && run.id === this.runId && run.owner !== this.owner;
  }

  /** 저장을 먼저 지우고 준다. 사이에 창이 닫혀도 두 번 받지 못한다. */
  private pay(id: string, summary: RunSummary, won: boolean): Payout | null {
    // 다른 탭이 다른 판을 적어 두었으면 그것은 남긴다.
    if (decodeRun(this.store.readRun())?.id === id) this.store.clearRun();
    return this.update((profile) => recordRun(profile, id, summary, won));
  }
}
