import { TICK } from '../data/rules.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import type { Settings } from '../data/settings.ts';
import { choose, createRun, reroll, step } from '../sim/index.ts';
import type { GameState, Input } from '../sim/types.ts';
import type { ScreenName } from '../ui/index.ts';
import type { AudioPort, RenderPort } from './ports.ts';

/** 한 프레임이 아무리 늦어도 이만큼만 따라잡는다(초). */
const MAX_FRAME = 0.1;
/** 60Hz 화면의 작은 흔들림을 한 틱으로 맞추는 폭. 두 틱과 영 틱이 번갈아 나오는 떨림을 막는다. */
const SNAP = 0.002;
/** 올가미로 지웠을 때 잠깐 멈추는 시간 */
const FREEZE = { base: 0.045, perKill: 0.007, max: 0.11 } as const;
/** 올가미 연출을 보여 주느라 카드가 기다리는 최대 시간 */
const CHOICE_WAIT = 0.65;
const RESULT_WAIT = 0.7;

export interface GameDeps {
  renderer: RenderPort;
  audio: AudioPort;
  show(name: ScreenName, state: Readonly<GameState> | null): void;
  readInput(): Input;
}

/** 화면 사이를 오가며 규칙을 정해진 간격으로 돌린다. */
export class Game {
  readonly settings: Settings = { ...DEFAULT_SETTINGS };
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

  constructor(deps: GameDeps) {
    this.deps = deps;
    this.configureAudio();
  }

  toggleSound(): void {
    this.settings.sound = !this.settings.sound;
    this.configureAudio();
  }

  setCovered(covered: boolean): void {
    if (covered) this.pause();
    this.covered = covered;
    this.configureAudio();
    // 감췄던 화면이 돌아오면 초점도 되돌린다.
    if (!covered) this.deps.show(this.screen, this.run);
  }

  start(): void {
    this.run = createRun({ seed: Date.now() >>> 0, characterId: 'clerk', meta: {} });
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

  quit(): void {
    this.run = null;
    this.show('title');
  }

  frame(elapsed: number): void {
    const { run, deps } = this;
    if (!run || this.covered) return;
    const dt = Math.min(elapsed, MAX_FRAME);
    if (this.screen === 'play') {
      if (run.status === 'running') this.simulate(run, dt);
      else this.waitForScreen(run, dt);
    }
    if (this.screen !== 'pause') deps.renderer.advance(dt);
    deps.renderer.draw(run, Math.min(1, this.owed / TICK), this.settings);
  }

  private show(name: ScreenName): void {
    this.screen = name;
    this.waited = 0;
    this.deps.show(name, this.run);
  }

  private configureAudio(): void {
    this.deps.audio.configure(this.settings, this.covered);
  }

  private publish(state: GameState): void {
    this.deps.audio.consume(state.events, state);
    this.deps.renderer.consume(state.events, state, this.settings);
    for (const event of state.events) {
      if (event.type !== 'loop' || event.kills === 0) continue;
      this.freeze = Math.min(FREEZE.max, FREEZE.base + FREEZE.perKill * event.kills);
    }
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
