import { CHARACTERS } from '../data/characters.ts';
import type { Settings } from '../data/settings.ts';
import { choose, reroll, step } from '../sim/index.ts';
import type { CharacterData } from '../data/schema.ts';
import type { CharacterId, GameState, MetaId } from '../sim/types.ts';
import type { ScreenName, SettingKey, Settlement, UiActions } from '../ui/view.ts';
import { adjustSetting } from './adjust.ts';
import { Archive } from './archive.ts';
import { newRun } from './new-run.ts';
import type { GameDeps } from './ports.ts';
import { buy, isUnlocked, lockedCharacters, recordBoss } from './profile.ts';
import type { Profile } from './profile.ts';
import { MAX_FRAME, Ticker } from './ticker.ts';
import { NOTICES, savedView, screenData } from './views.ts';

/** 올가미 연출을 보여 주느라 카드가 기다리는 최대 시간 */
const CHOICE_WAIT = 0.65;
const RESULT_WAIT = 0.7;
/** 하던 판을 저장하는 간격(판의 시계로 초) */
const SAVE_EVERY = 10;

/** 화면 사이를 오가며 규칙을 정해진 간격으로 돌린다. */
export class Game implements UiActions {
  readonly profile: Profile;
  readonly settings: Settings;
  private readonly archive: Archive;
  run: GameState | null = null;
  screen: ScreenName = 'title';
  /** F9로 숨긴 상태. 그동안 판도 연출도 소리도 멈춘다. */
  covered = false;
  /** 새 판에서 처음 움직이기를 기다리는 중. 안내문을 읽는 동안 맞지 않게 한다. */
  waiting = false;
  private readonly deps: GameDeps;
  private readonly ticker = new Ticker();
  /** 판이 멈춘 뒤 선택 · 결과 화면을 띄우기까지 지난 시간 */
  private waited = 0;
  /** 설정 화면에서 돌아갈 곳 */
  private returnTo: 'title' | 'pause' = 'title';
  /** 끝난 판의 정산. 있으면 다시 더하지 않는다. */
  private settlement: Settlement | null = null;
  /** 이 판을 시작할 때 잠겨 있던 캐릭터 */
  private locked: CharacterData[] = [];
  /** 마지막으로 저장한 판의 시각 */
  private savedAt = 0;
  /** 제목 화면에 보일 알림. 제목을 다시 열면 사라진다. */
  private notice: string | null = null;

  constructor(deps: GameDeps) {
    this.deps = deps;
    this.archive = new Archive(deps.store);
    this.profile = this.archive.profile;
    this.settings = this.profile.settings;
    this.configureAudio();
  }

  toggleSound(): void {
    this.settings.sound = !this.settings.sound;
    this.applySettings();
  }

  adjust(key: SettingKey, direction: -1 | 0 | 1): void {
    if (this.screen !== 'settings') return;
    adjustSetting(this.profile, key, direction);
    this.applySettings();
  }

  openTitle(notice: string | null = null): void {
    this.run = null;
    this.notice = notice;
    const refund = this.archive.refundUnusable();
    if (refund !== null) this.notice = NOTICES.refund(refund);
    this.show('title');
  }

  openSelect(): void {
    this.run = null;
    this.show(this.archive.saved() ? 'discard' : 'select');
  }

  discardRun(): void {
    if (this.screen !== 'discard') return;
    const saved = this.archive.saved();
    if (saved) this.archive.discard(saved);
    this.show('select');
  }

  continueRun(): void {
    if (this.screen !== 'title' && this.screen !== 'discard') return;
    // 제목을 띄워 둔 사이에 다른 탭이 끝냈을 수 있어 다시 읽는다.
    const saved = this.archive.saved();
    if (!saved?.state) {
      this.openTitle();
      return;
    }
    this.archive.adopt(saved, saved.state);
    this.enter(saved.state);
    this.show('pause');
  }

  openUpgrade(): void {
    this.run = null;
    this.show('upgrade');
  }

  openSettings(): void {
    this.returnTo = this.screen === 'pause' ? 'pause' : 'title';
    this.show('settings');
  }

  back(): void {
    if (this.screen === 'settings') this.show(this.returnTo);
    else if (this.screen !== 'play' && this.screen !== 'choice' && this.screen !== 'pause') {
      this.openTitle();
    }
  }

  buy(id: MetaId): void {
    if (this.screen !== 'upgrade') return;
    this.archive.update((profile) => buy(profile, id));
    this.show('upgrade');
  }

  setCovered(covered: boolean): void {
    if (covered) this.pause();
    this.covered = covered;
    this.configureAudio();
    // 감췄던 화면이 돌아오면 초점도 되돌린다.
    if (!covered) this.present();
  }

  /** 적지 않으면 마지막에 고른 캐릭터와 덧칠 단계로 다시 한다. */
  start(character: CharacterId = this.profile.character, tier = this.profile.tier): void {
    const { archive, profile } = this;
    const data = CHARACTERS.find((item) => item.id === character);
    if (!data || !isUnlocked(profile, data)) return;
    // 고르는 사이에 다른 탭이 저장한 판이 있으면 접고 골드를 준다. 저장할 자리는 하나뿐이다.
    const left = archive.saved();
    if (left) archive.discard(left);
    const run = archive.update(() => newRun(profile, character, tier));
    archive.begin();
    this.enter(run);
    this.show('play');
  }

  /** 새 판이나 저장된 판을 앞에 놓는다. */
  private enter(run: GameState): void {
    this.locked = lockedCharacters(this.profile);
    this.settlement = null;
    this.run = run;
    this.ticker.reset();
    this.savedAt = run.time;
    this.waiting = run.time === 0;
    this.deps.renderer.reset();
  }

  choose(index: number): void {
    if (!this.run || this.screen !== 'choice' || !this.run.choices?.[index]) return;
    choose(this.run, index);
    this.afterChoice(this.run);
  }

  reroll(): void {
    if (!this.run || this.screen !== 'choice' || this.run.player.rerolls <= 0) return;
    reroll(this.run);
    this.afterChoice(this.run);
  }

  pause(): void {
    if (this.screen !== 'play' || !this.run || !this.checkpoint(this.run)) return;
    if (this.run.status === 'running') this.show('pause');
  }

  resume(): void {
    if (this.screen !== 'pause' || !this.run || !this.checkpoint(this.run)) return;
    // 고르던 중에 저장된 판은 카드로 돌아간다.
    this.show(this.run.status === 'choosing' ? 'choice' : 'play');
  }

  /** 포기해도 판은 끝난 것이므로 거기까지의 골드를 받는다. */
  quit(): void {
    if (this.screen !== 'pause' || !this.run) return;
    if (this.settle(this.run, 'quit')) this.show('result');
  }

  frame(elapsed: number): void {
    const { run, deps } = this;
    if (!run || this.covered) return;
    const dt = Math.min(elapsed, MAX_FRAME);
    if (this.screen === 'play') {
      if (run.status === 'running') this.simulate(run, dt);
      else this.waitForScreen(run, dt);
    }
    const still = this.screen === 'pause' || this.screen === 'settings';
    if (!still) deps.renderer.advance(dt);
    deps.renderer.draw(run, this.ticker.alpha, this.settings);
  }

  private show(name: ScreenName): void {
    this.screen = name;
    this.waited = 0;
    this.present();
  }

  private present(): void {
    const { archive, notice } = this;
    const menu = this.screen === 'title' || this.screen === 'discard';
    const saved = menu ? savedView(archive.saved()) : null;
    this.deps.show(this.screen, screenData(archive, this.run, this.settlement, { saved, notice }));
  }

  private applySettings(): void {
    this.archive.update(() => {});
    this.configureAudio();
    if (this.screen === 'settings') this.show('settings');
  }

  /** 하던 판을 저장한다. 다른 탭이 이어받았으면 판을 놓고 제목으로 가며 false */
  private checkpoint(state: GameState): boolean {
    if (state.status !== 'running' && state.status !== 'choosing') return true;
    this.savedAt = state.time;
    return this.archive.keep(state) || this.letGo();
  }

  private letGo(): false {
    this.openTitle(NOTICES.taken);
    return false;
  }

  /** 판이 끝난 그 자리에서 골드와 기록을 저장한다. 결과 화면을 기다리다 창을 닫아도 남는다. */
  private settle(state: GameState, outcome: Settlement['outcome']): boolean {
    if (this.settlement) return true;
    const payout = this.archive.finish(state, outcome === 'won');
    if (!payout) return this.letGo();
    const { gold: earned, stamps } = payout;
    const opened = this.locked.filter((item) => isUnlocked(this.profile, item));
    const unlocked = opened.map((item) => item.name);
    this.settlement = { outcome, earned, unlocked, tier: state.config.tier, stamps };
    return true;
  }

  private configureAudio(): void {
    this.deps.audio.configure(this.settings, this.covered);
  }

  private publish(state: GameState): void {
    this.deps.audio.consume(state.events, state);
    this.deps.renderer.consume(state.events, state, this.settings);
    this.deps.notify?.(state.events, state);
    for (const event of state.events) {
      // 해금은 판이 끝나기를 기다리지 않고 바로 남긴다.
      if (event.type === 'boss' && event.phase === 'down') {
        const { boss } = event;
        this.archive.update((profile) => recordBoss(profile, boss));
      }
      if (event.type === 'loop' && event.kills > 0) this.ticker.freeze(event.kills);
    }
    if (state.status === 'dead' || state.status === 'won') this.settle(state, state.status);
  }

  /** 기다리는 동안에는 step을 부르지 않는다. 그래서 규칙의 시간과 난수는 그대로다. */
  private isWaiting(): boolean {
    if (!this.waiting) return false;
    const { x, y } = this.deps.readInput();
    this.waiting = x === 0 && y === 0;
    return this.waiting;
  }

  private simulate(state: GameState, dt: number): void {
    if (this.isWaiting()) return;
    this.ticker.advance(dt, () => {
      step(state, this.deps.readInput());
      this.publish(state);
      return state.status === 'running';
    });
    if (state.time - this.savedAt >= SAVE_EVERY) this.checkpoint(state);
  }

  private waitForScreen(state: GameState, dt: number): void {
    this.waited += dt;
    if (state.status !== 'choosing') {
      if (this.waited >= RESULT_WAIT) this.show('result');
      return;
    }
    if (!this.deps.renderer.isBusy() || this.waited >= CHOICE_WAIT) this.offer(state);
  }

  /** 고른 뒤에도 레벨이 더 남았으면 다음 카드를 바로 띄운다. */
  private afterChoice(state: GameState): void {
    this.publish(state);
    if (state.status === 'choosing') this.offer(state);
    else this.show('play');
  }

  /** 카드를 띄우고 저장한다. 껐다 켜도 같은 카드가 나온다. */
  private offer(state: GameState): void {
    if (this.checkpoint(state)) this.show('choice');
  }
}
