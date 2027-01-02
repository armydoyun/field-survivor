/** 사람의 조작에 소리를 붙인다: 어떤 버튼 · 키가 어떤 소리를 내는지는 여기만 본다. */
import type { UiActions } from '../ui/view.ts';
import type { Game } from './game.ts';
import type { AudioPort } from './ports.ts';

export type VoicedGame = ReturnType<typeof voiced>;

/** 동작의 앞뒤를 견주어 소리를 고르는 법 */
function judges(game: Game, audio: AudioPort) {
  /** 화면이 바뀌면 name, 아니면 조용하다. */
  function go(name: 'press' | 'back', act: () => void): void {
    const before = game.screen;
    act();
    if (game.screen !== before) audio.ui(name);
  }

  /** 읽은 값이 바뀌면 name, 그대로면(잠긴 것 · 끝의 값 · 골드 부족) deny */
  function change(
    read: () => unknown,
    act: () => void,
    name: 'press' | 'circle' | 'pick' | 'buy' | null,
  ): void {
    const before = read();
    act();
    if (read() === before) audio.ui('deny');
    else if (name) audio.ui(name);
  }

  /** 설정 한 줄. 음량은 바뀐 크기로 눌리는 소리가 난다. */
  function setting(key: string, act: () => void): void {
    if (game.screen !== 'settings') return;
    const read = () => JSON.stringify(game.settings);
    if (key !== 'sound') {
      change(read, act, key === 'volume' ? 'press' : 'circle');
      return;
    }
    // 켜는 순간에는 press, 끄는 쪽은 조용하다. 이미 그 값이면 막힌 소리
    const wasOn = game.settings.sound;
    change(read, act, null);
    if (game.settings.sound && !wasOn) audio.ui('press');
  }

  /** 카드가 새로 놓이거나 판으로 돌아가면 달라진다. */
  const offered = () => game.run?.choices;

  /** 카드 화면에서만 받는다. 판 도중의 1 2 3 · R은 조용하다. */
  function card(act: () => void): void {
    if (game.screen === 'choice') change(offered, act, 'pick');
  }

  return { go, change, setting, card };
}

/** 메뉴에서 고르는 것: 지면 · 카드 · 덧칠 · 강화 · 도감의 갈피 */
function picks(game: Game, audio: AudioPort) {
  const { change } = judges(game, audio);
  const recorded = () => JSON.stringify(game.profile);
  return {
    pickStage: (direction) => change(recorded, () => game.pickStage(direction), 'circle'),
    setStage: (stage) => change(recorded, () => game.setStage(stage), 'circle'),
    pickCharacter: (id) =>
      change(
        () => game.selection.character,
        () => game.pickCharacter(id),
        'circle',
      ),
    pickTier: (id, direction) => change(recorded, () => game.pickTier(id, direction), 'circle'),
    setTier: (id, tier) => change(recorded, () => game.setTier(id, tier), 'circle'),
    buy: (id) => change(recorded, () => game.buy(id), 'buy'),
  } satisfies Partial<UiActions>;
}

/**
 * Game의 동작을 부르고 무엇이 달라졌는지 보고 한 번 소리 낸다.
 * Game이 안에서 스스로 부르는 것(자동 일시정지, 이어받긴 판)은 거치지 않아 조용하다.
 */
export function voiced(game: Game, audio: AudioPort) {
  const { go, change, setting, card } = judges(game, audio);
  const recorded = () => JSON.stringify(game.profile);

  const actions: UiActions = {
    openTitle: () => go('back', () => game.openTitle()),
    openSelect: () => go('press', () => game.openSelect()),
    begin: () => go('press', () => game.begin()),
    openPractice: () => go('press', () => game.openPractice()),
    leavePractice: () => go('press', () => game.leavePractice()),
    continueRun: () => go('press', () => game.continueRun()),
    discardRun: () => go('press', () => game.discardRun()),
    openUpgrade: () => go('press', () => game.openUpgrade()),
    openStamps: () => go('press', () => game.openStamps()),
    openBook: () => go('press', () => game.openBook()),
    bookTab: (tab) =>
      change(
        () => game.bookPage,
        () => game.bookTab(tab),
        'circle',
      ),
    leafBook: () => audio.ui('move'),
    openSettings: () => go('press', () => game.openSettings()),
    back: () => go('back', () => game.back()),
    resetNotes: () => change(recorded, () => game.resetNotes(), 'press'),
    pause: () => go('back', () => game.pause()),
    resume: () => go('press', () => game.resume()),
    inspect() {
      if (game.screen === 'pause') audio.ui('press');
      else go('press', () => game.inspect());
    },
    quit: () => go('press', () => game.quit()),
    saveDoodle(picture: HTMLCanvasElement) {
      audio.ui('press');
      game.saveDoodle(picture);
    },
    start: (character, tier) =>
      change(
        () => game.run,
        () => game.start(character, tier),
        'press',
      ),
    ...picks(game, audio),
    adjust: (key, direction) => setting(key, () => game.adjust(key, direction)),
    setSetting: (key, index) => setting(key, () => game.setSetting(key, index)),
    choose: (index) => card(() => game.choose(index)),
    reroll: () => card(() => game.reroll()),
  };

  return {
    ...actions,
    get screen() {
      return game.screen;
    },
    /** 연습장의 판이 앞에 있다. */
    get practicing() {
      return game.run?.practice !== undefined && ['play', 'choice'].includes(game.screen);
    },
    toggleSound() {
      game.toggleSound();
      // 켜는 순간에만 들린다.
      if (game.settings.sound) audio.ui('press');
    },
    /** 키보드로 초점을 옮겼다. */
    moved: () => audio.ui('move'),
  };
}
