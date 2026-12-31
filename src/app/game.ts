import { CHARACTERS } from '../data/characters.ts';
import { TICK } from '../data/rules.ts';
import type { Settings } from '../data/settings.ts';
import { choose, createRun, earnedGold, reroll, step } from '../sim/index.ts';
import type { CharacterId, GameEvent, GameState, Input, MetaId } from '../sim/types.ts';
import type { ScreenData, ScreenName, SettingKey, Settlement, UiActions } from '../ui/view.ts';
import type { AudioPort, RenderPort } from './ports.ts';
import { buy, isUnlocked, recordBoss, recordRun } from './profile.ts';
import type { Profile } from './profile.ts';
import type { ProfileStore } from './storage.ts';
import { screenData } from './views.ts';

/** 한 프레임이 아무리 늦어도 이만큼만 따라잡는다(초). */
const MAX_FRAME = 0.1;
/** 60Hz 화면의 작은 흔들림을 한 틱으로 맞추는 폭. 두 틱과 영 틱이 번갈아 나오는 떨림을 막는다. */
const SNAP = 0.002;
/** 올가미로 지웠을 때 잠깐 멈추는 시간 */
const FREEZE = { base: 0.045, perKill: 0.007, max: 0.11 } as const;
/** 올가미 연출을 보여 주느라 카드가 기다리는 최대 시간 */
const CHOICE_WAIT = 0.65;
const RESULT_WAIT = 0.7;
/** 설정에서 음량이 한 번에 움직이는 칸 수(10칸 = 100%) */
const VOLUME_STEPS = 10;

export interface GameDeps {
  renderer: RenderPort;
  audio: AudioPort;
  show(name: ScreenName, data: ScreenData): void;
  /** 판에서 일어난 일 가운데 화면이 알릴 것(도장 상자) */
  notify?(events: readonly GameEvent[], state: Readonly<GameState>): void;
  readInput(): Input;
  store: ProfileStore;
}

/** 화면 사이를 오가며 규칙을 정해진 간격으로 돌린다. */
export class Game implements UiActions {
  readonly profile: Profile;
  readonly settings: Settings;
  run: GameState | null = null;
  screen: ScreenName = 'title';
  /** F9로 숨긴 상태. 그동안 판도 연출도 소리도 멈춘다. */
  covered = false;
  /** 새 판에서 처음 움직이기를 기다리는 중. 안내문을 읽는 동안 맞지 않게 한다. */
  waiting = false;
  private readonly deps: GameDeps;
  /** 아직 규칙에 쓰지 않은 실제 시간 */
  private owed = 0;
  private freeze = 0;
  /** 판이 멈춘 뒤 선택 · 결과 화면을 띄우기까지 지난 시간 */
  private waited = 0;
  /** 설정 화면에서 돌아갈 곳 */
  private returnTo: 'title' | 'pause' = 'title';
  /** 끝난 판의 정산. 있으면 다시 더하지 않는다. */
  private settlement: Settlement | null = null;
  /** 이 판을 시작할 때 잠겨 있던 캐릭터 */
  private locked: CharacterId[] = [];

  constructor(deps: GameDeps) {
    this.deps = deps;
    this.profile = deps.store.load();
    this.settings = this.profile.settings;
    this.configureAudio();
  }

  toggleSound(): void {
    this.settings.sound = !this.settings.sound;
    this.save();
    this.configureAudio();
    if (this.screen === 'settings') this.show('settings');
  }

  adjust(key: SettingKey, direction: -1 | 0 | 1): void {
    if (this.screen !== 'settings') return;
    if (key === 'volume') {
      const step = Math.round(this.settings.volume * VOLUME_STEPS) + (direction || 1);
      // Enter · 클릭은 끝에서 처음으로 돌고, 좌우 키는 끝에서 멈춘다.
      const wrapped = direction === 0 && step > VOLUME_STEPS ? 0 : step;
      this.settings.volume = Math.min(VOLUME_STEPS, Math.max(0, wrapped)) / VOLUME_STEPS;
    } else if (key !== 'ink') {
      this.settings[key] = direction === 0 ? !this.settings[key] : direction > 0;
    }
    this.save();
    this.configureAudio();
    this.show('settings');
  }

  openTitle(): void {
    this.run = null;
    this.show('title');
  }

  openSelect(): void {
    this.run = null;
    this.show('select');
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
    if (this.screen !== 'upgrade' || !buy(this.profile, id)) return;
    this.save();
    this.show('upgrade');
  }

  setCovered(covered: boolean): void {
    if (covered) this.pause();
    this.covered = covered;
    this.configureAudio();
    // 감췄던 화면이 돌아오면 초점도 되돌린다.
    if (!covered) this.present();
  }

  /** 캐릭터를 적지 않으면 마지막에 고른 캐릭터로 다시 한다. */
  start(character: CharacterId = this.profile.character): void {
    const data = CHARACTERS.find((item) => item.id === character);
    if (!data || !isUnlocked(this.profile, data)) return;
    this.profile.character = character;
    this.save();
    this.locked = CHARACTERS.filter((item) => !isUnlocked(this.profile, item)).map(
      (item) => item.id,
    );
    this.settlement = null;
    const meta = { ...this.profile.upgrades };
    this.run = createRun({ seed: Date.now() >>> 0, characterId: character, meta });
    this.owed = 0;
    this.freeze = 0;
    this.waiting = true;
    this.deps.renderer.reset();
    this.show('play');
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
    if (this.screen === 'play' && this.run?.status === 'running') this.show('pause');
  }

  resume(): void {
    if (this.screen === 'pause') this.show('play');
  }

  /** 포기해도 판은 끝난 것이므로 거기까지의 골드를 받는다. */
  quit(): void {
    if (this.screen !== 'pause' || !this.run) return;
    this.settle(this.run, 'quit');
    this.show('result');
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
    deps.renderer.draw(run, Math.min(1, this.owed / TICK), this.settings);
  }

  private show(name: ScreenName): void {
    this.screen = name;
    this.waited = 0;
    this.present();
  }

  private present(): void {
    const { persistent } = this.deps.store;
    this.deps.show(this.screen, screenData(this.profile, this.run, this.settlement, persistent));
  }

  private save(): void {
    this.deps.store.save(this.profile);
  }

  /** 판이 끝난 그 자리에서 골드와 기록을 저장한다. 결과 화면을 기다리다 창을 닫아도 남는다. */
  private settle(state: GameState, outcome: Settlement['outcome']): void {
    if (this.settlement) return;
    const { stats, time } = state;
    const earned = earnedGold(state);
    const { kills, loopBest, bosses } = stats;
    const won = outcome === 'won';
    recordRun(this.profile, { time, kills, loopBest, won, gold: earned, bosses });
    const unlocked = CHARACTERS.filter(
      (item) => this.locked.includes(item.id) && isUnlocked(this.profile, item),
    ).map((item) => item.name);
    this.settlement = { outcome, earned, unlocked };
    this.save();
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
        recordBoss(this.profile, event.boss);
        this.save();
      }
      if (event.type !== 'loop' || event.kills === 0) continue;
      this.freeze = Math.min(FREEZE.max, FREEZE.base + FREEZE.perKill * event.kills);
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
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.owed += Math.abs(dt - TICK) < SNAP ? TICK : dt;
    // 더해 온 오차로 한 틱이 밀리지 않게 아주 작은 여유를 둔다.
    while (this.owed >= TICK - 1e-9 && state.status === 'running' && this.freeze <= 0) {
      this.owed = Math.max(0, this.owed - TICK);
      step(state, this.deps.readInput());
      this.publish(state);
    }
  }

  private waitForScreen(state: GameState, dt: number): void {
    this.waited += dt;
    if (state.status !== 'choosing') {
      if (this.waited >= RESULT_WAIT) this.show('result');
      return;
    }
    if (!this.deps.renderer.isBusy() || this.waited >= CHOICE_WAIT) this.show('choice');
  }

  /** 고른 뒤에도 레벨이 더 남았으면 다음 카드를 바로 띄운다. */
  private afterChoice(state: GameState): void {
    this.publish(state);
    this.show(state.status === 'choosing' ? 'choice' : 'play');
  }
}
