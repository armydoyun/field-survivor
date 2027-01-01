/** 화면 전환과 화면의 버튼 · 키가 부르는 모든 동작(UiActions). */
import { CHARACTERS } from '../data/characters.ts';
import type { Settings } from '../data/settings.ts';
import { choose, reroll } from '../sim/index.ts';
import type { GuideId } from '../data/schema.ts';
import type { CharacterId, GameState, MetaId, StageId } from '../sim/types.ts';
import type { ScreenName, SettingKey, UiActions } from '../ui/view.ts';
import { adjustSetting, setSetting } from './adjust-setting.ts';
import { Archive } from './archive.ts';
import { fieldGuide, markGuides } from './guides.ts';
import { newRun } from './new-run.ts';
import { pickStage, pickTier, stageBeside } from './pick-run.ts';
import type { GameDeps } from './ports.ts';
import { saveDoodle } from './save-doodle.ts';
import { RunSession } from './run-session.ts';
import { buy } from './shop.ts';
import { allowedStage, allowedTier, isUnlocked } from './unlocks.ts';
import type { Profile } from './profile.ts';
import { MAX_FRAME } from './ticker.ts';
import { NOTICES, savedView, screenData } from './screen-data.ts';

/** 올가미 연출을 보여 주느라 카드가 기다리는 최대 시간 */
const CHOICE_WAIT = 0.65;
const RESULT_WAIT = 0.7;

/** 화면의 버튼과 키가 부르는 모든 일의 입구. 판 하나를 돌리는 일은 RunSession이 한다. */
export class Game implements UiActions {
  readonly profile: Profile;
  readonly settings: Settings;
  private readonly archive: Archive;
  private readonly session: RunSession;
  screen: ScreenName = 'title';
  /** F9로 숨긴 상태. 그동안 판도 연출도 소리도 멈춘다. */
  covered = false;
  private readonly deps: GameDeps;
  /** 판이 멈춘 뒤 선택 · 결과 화면을 띄우기까지 지난 시간 */
  private waited = 0;
  /** 설정 화면에서 돌아갈 곳 */
  private returnTo: 'title' | 'pause' = 'title';
  /** 제목 화면에 보일 알림. 제목을 다시 열면 사라진다. */
  private notice: string | null = null;

  constructor(deps: GameDeps) {
    this.deps = deps;
    this.archive = new Archive(deps.store);
    this.profile = this.archive.profile;
    this.settings = this.profile.settings;
    this.session = new RunSession(deps, this.archive, () => this.openTitle(NOTICES.taken));
    this.configureAudio();
  }

  get run(): GameState | null {
    return this.session.run;
  }

  /** 새 판에서 처음 움직이기를 기다리는 중 */
  get waiting(): boolean {
    return this.session.waiting;
  }

  /** 전투 화면에 지금 띄울 첫 판 안내 */
  get guide(): GuideId | null {
    return this.run ? fieldGuide(this.profile, this.run) : null;
  }

  /** 제목 화면이 보인다. 그 그림은 이때만 움직인다. */
  get titleShown(): boolean {
    return this.screen === 'title' && !this.covered;
  }

  /** 새 판의 지면 */
  private get stage(): StageId {
    return this.deps.stage ?? allowedStage(this.profile, this.profile.stage);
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

  setSetting(key: SettingKey, index: number): void {
    if (this.screen !== 'settings') return;
    setSetting(this.profile, key, index);
    this.applySettings();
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
    this.setStage(stageBeside(this.profile, this.stage, direction));
  }

  setStage(stage: StageId): void {
    if (this.screen !== 'select') return;
    this.archive.update((profile) => pickStage(profile, stage));
    this.show('select');
  }

  /** 캐릭터마다 열린 단계가 달라, 보이는 단계에서 한 칸 움직인 것을 기억한다. */
  pickTier(character: CharacterId, direction: -1 | 1): void {
    this.setTier(character, allowedTier(this.profile, character, this.stage) + direction);
  }

  setTier(character: CharacterId, tier: number): void {
    if (this.screen !== 'select') return;
    this.archive.update((profile) => pickTier(profile, character, this.stage, tier));
    this.show('select');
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
  start(character: CharacterId = this.profile.character, tier?: number): void {
    const { archive, profile, stage } = this;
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
      if (run.status === 'running') this.session.advance(run, dt);
      else this.waitForScreen(run, dt);
    }
    const still = this.screen === 'pause' || this.screen === 'settings';
    if (!still) deps.renderer.advance(dt);
    deps.renderer.draw(run, this.session.alpha, this.settings, deps.pointer?.goal ?? null);
  }

  private show(name: ScreenName): void {
    this.screen = name;
    this.waited = 0;
    this.present();
  }

  private present(): void {
    // 돌아온 뒤에는 새로 눌러야 움직인다.
    this.deps.pointer?.release();
    const { archive, notice } = this;
    const menu = this.screen === 'title' || this.screen === 'discard';
    const saved = menu ? savedView(archive.saved()) : null;
    this.deps.show(
      this.screen,
      screenData(archive, this.run, this.session.settlement, this.stage, {
        saved,
        notice,
        touch: this.deps.touch ?? false,
      }),
    );
  }

  private applySettings(): void {
    this.archive.update(() => {});
    this.configureAudio();
    if (this.screen === 'settings') this.show('settings');
  }

  private configureAudio(): void {
    this.deps.audio.configure(this.settings, this.covered);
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
    this.session.publish(state);
    if (state.status === 'choosing') this.offer(state);
    else this.show('play');
  }

  /** 카드를 띄우고 저장한다. 껐다 켜도 같은 카드가 나온다. */
  private offer(state: GameState): void {
    if (this.session.checkpoint(state)) this.show('choice');
  }
}
