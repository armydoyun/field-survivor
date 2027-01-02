/** 화면 전환과 화면의 버튼 · 키가 부르는 모든 동작(UiActions). */
import { CHARACTERS } from '../data/characters.ts';
import type { Settings } from '../data/settings.ts';
import { choose, reroll } from '../sim/index.ts';
import type { CharacterId, GameState, MetaId, StageId } from '../sim/types.ts';
import type { ScreenName, SettingKey, UiActions } from '../ui/view.ts';
import { Archive } from './archive.ts';
import { markGuides } from './guides.ts';
import { newRun } from './new-run.ts';
import { Notes } from './notes.ts';
import { Selection } from './pick-run.ts';
import type { GameDeps } from './ports.ts';
import { saveDoodle } from './save-doodle.ts';
import { RunSession } from './run-session.ts';
import { buy } from './shop.ts';
import { isUnlocked } from './unlocks.ts';
import type { Profile } from './profile.ts';
import { MAX_FRAME } from './ticker.ts';
import { NOTICES, screenData } from './screen-data.ts';
import { ScreenWait } from './screen-wait.ts';
import { SettingsDesk } from './settings-desk.ts';

/** 화면의 버튼과 키가 부르는 모든 일의 입구. 판 하나를 돌리는 일은 RunSession이 한다. */
export class Game implements UiActions {
  readonly profile: Profile;
  readonly settings: Settings;
  private readonly archive: Archive;
  private readonly session: RunSession;
  /** 캐릭터 선택에서 고른 것 */
  readonly selection: Selection;
  screen: ScreenName = 'title';
  private readonly desk: SettingsDesk;
  readonly notes: Notes;
  private readonly deps: GameDeps;
  private readonly wait = new ScreenWait();
  /** 설정 화면에서 돌아갈 곳 */
  private returnTo: 'title' | 'pause' = 'title';
  /** 제목 화면에 보일 알림. 제목을 다시 열면 사라진다. */
  private notice: string | null = null;

  constructor(deps: GameDeps) {
    this.deps = deps;
    this.archive = new Archive(deps.store);
    this.profile = this.archive.profile;
    this.notes = new Notes(this.archive);
    this.settings = this.profile.settings;
    this.selection = new Selection(this.archive, deps.stage ?? null);
    this.session = new RunSession(deps, this.archive, () => this.openTitle(NOTICES.taken));
    this.desk = new SettingsDesk(this.archive, deps.audio);
  }

  /** F9로 숨긴 상태. 그동안 판도 연출도 소리도 멈춘다. */
  get covered(): boolean {
    return this.desk.covered;
  }

  get run(): GameState | null {
    return this.session.run;
  }

  /** 새 판에서 처음 움직이기를 기다리는 중 */
  get waiting(): boolean {
    return this.session.waiting;
  }

  /** 제목 화면이 보인다. 그 그림은 이때만 움직인다. */
  get titleShown(): boolean {
    return this.screen === 'title' && !this.covered;
  }

  toggleSound(): void {
    this.desk.toggleSound();
    this.redrawSettings();
  }

  adjust(key: SettingKey, direction: -1 | 0 | 1): void {
    if (this.screen !== 'settings') return;
    this.desk.adjust(key, direction);
    this.redrawSettings();
  }

  setSetting(key: SettingKey, index: number): void {
    if (this.screen !== 'settings') return;
    this.desk.set(key, index);
    this.redrawSettings();
  }

  openTitle(notice: string | null = null): void {
    this.session.close();
    this.notice = notice;
    const refund = this.archive.refundUnusable();
    if (refund !== null) this.notice = NOTICES.refund(refund);
    this.show('title');
  }

  openSelect(): void {
    this.session.close();
    this.selection.forgetCharacter();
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
    this.session.open(saved.state);
    this.show('pause');
  }

  openUpgrade(): void {
    this.session.close();
    this.show('upgrade');
  }

  openStamps(): void {
    this.session.close();
    this.show('stamps');
  }

  pickStage(direction: -1 | 0 | 1): void {
    this.reselect(() => this.selection.stageStep(direction));
  }

  setStage(stage: StageId): void {
    this.reselect(() => this.selection.setStage(stage));
  }

  pickCharacter(character: CharacterId): void {
    this.reselect(() => this.selection.pickCharacter(character));
  }

  pickTier(character: CharacterId, direction: -1 | 1): void {
    this.reselect(() => this.selection.tierStep(character, direction));
  }

  setTier(character: CharacterId, tier: number): void {
    this.reselect(() => this.selection.setTier(character, tier));
  }

  /** 캐릭터 선택에서만 고르고, 고른 대로 다시 그린다. */
  private reselect(change: () => void): void {
    if (this.screen !== 'select') return;
    change();
    this.show('select');
  }

  openSettings(): void {
    this.returnTo = this.screen === 'pause' ? 'pause' : 'title';
    this.show('settings');
  }

  resetNotes(): void {
    if (this.screen !== 'settings') return;
    this.notes.forget();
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
    this.desk.cover(covered);
    // 감췄던 화면이 돌아오면 초점도 되돌린다.
    if (!covered) this.present();
  }

  /** 적지 않으면 마지막에 고른 캐릭터와 덧칠 단계로 다시 한다. */
  start(character: CharacterId = this.profile.character, tier?: number): void {
    const { archive, profile } = this;
    const { stage } = this.selection;
    const data = CHARACTERS.find((item) => item.id === character);
    if (!data || !isUnlocked(profile, data)) return;
    // 고르는 사이에 다른 탭이 저장한 판이 있으면 접고 골드를 준다. 저장할 자리는 하나뿐이다.
    const left = archive.saved();
    if (left) archive.discard(left);
    const run = archive.update(() => newRun(profile, character, stage, tier));
    archive.begin();
    this.session.open(run);
    this.show('play');
  }

  choose(index: number): void {
    if (!this.run || this.screen !== 'choice' || !this.run.choices?.[index]) return;
    choose(this.run, index);
    markGuides(this.archive, ['choice']);
    this.afterChoice(this.run);
  }

  reroll(): void {
    if (!this.run || this.screen !== 'choice' || this.run.player.rerolls <= 0) return;
    reroll(this.run);
    this.afterChoice(this.run);
  }

  pause(): void {
    if (this.screen !== 'play' || !this.run || !this.session.checkpoint(this.run)) return;
    if (this.run.status === 'running') this.show('pause');
  }

  /** 왼쪽 위의 가진 것을 눌렀다. 판 도중이면 멈춘다(레벨업 화면에서는 아무 일도 없다). */
  inspect(): void {
    if (this.screen === 'play') this.pause();
  }

  resume(): void {
    if (this.screen !== 'pause' || !this.run || !this.session.checkpoint(this.run)) return;
    // 고르던 중에 저장된 판은 카드로 돌아간다.
    this.show(this.run.status === 'choosing' ? 'choice' : 'play');
  }

  /** 포기해도 판은 끝난 것이므로 거기까지의 골드를 받는다. */
  readonly saveDoodle = saveDoodle;

  quit(): void {
    if (this.screen !== 'pause' || !this.run) return;
    if (this.session.settle(this.run, 'quit')) this.show('result');
  }

  frame(elapsed: number): void {
    const { run, deps } = this;
    if (!run || this.covered) return;
    const dt = Math.min(elapsed, MAX_FRAME);
    if (this.screen === 'play') {
      this.notes.watch(run);
      if (run.status === 'running') this.session.advance(run, dt);
      else this.waitForScreen(run, dt);
    }
    const still = this.screen === 'pause' || this.screen === 'settings';
    if (!still) deps.renderer.advance(dt);
    deps.renderer.draw(run, this.session.alpha, this.settings, deps.pointer?.goal ?? null);
  }

  private show(name: ScreenName): void {
    if (name !== this.screen) this.notes.leave();
    this.screen = name;
    this.wait.reset();
    this.present();
  }

  private present(): void {
    // 돌아온 뒤에는 새로 눌러야 움직인다.
    this.deps.pointer?.release();
    const data = screenData(this.archive, {
      screen: this.screen,
      state: this.run,
      settlement: this.session.settlement,
      stage: this.selection.stage,
      character: this.selection.character,
      notice: this.notice,
      touch: this.deps.touch ?? false,
    });
    data.note = this.notes.forScreen(this.screen, data);
    this.deps.show(this.screen, data);
  }

  private redrawSettings(): void {
    if (this.screen === 'settings') this.show('settings');
  }

  private waitForScreen(state: GameState, dt: number): void {
    const due = this.wait.due(state.status, dt, this.deps.renderer.isBusy());
    if (due === 'result') this.show('result');
    else if (due === 'choice') this.offer(state);
  }

  /** 고른 뒤에도 레벨이 더 남았으면 다음 카드를 바로 띄운다. */
  private afterChoice(state: GameState): void {
    this.session.publish(state);
    if (state.status === 'choosing') this.offer(state);
    else this.show('play');
  }

  /** 카드를 띄우고 저장한다. 껐다 켜도 같은 카드가 나온다. */
  private offer(state: GameState): void {
    if (this.session.checkpoint(state)) this.show('choice');
  }
}
