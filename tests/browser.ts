/** 브라우저 흉내: 한 저장 장치를 나눠 쓰는 여러 탭 */
import { Game } from '../src/app/game.ts';
import type { GameDeps } from '../src/app/ports.ts';
import { openStore } from '../src/app/storage.ts';
import type { StorageLike } from '../src/app/storage.ts';
import type { Input } from '../src/sim/types.ts';
import type { ScreenData } from '../src/ui/view.ts';

export function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { storage, items };
}

/** 창을 하나 열어 제목 화면까지 온 것 */
export function openTab(
  storage: StorageLike | null,
  input: Input = { x: 1, y: 0 },
  pointer?: GameDeps['pointer'],
  stage?: GameDeps['stage'],
) {
  const shown: ScreenData[] = [];
  const game = new Game({
    renderer: {
      resize() {},
      reset() {},
      consume() {},
      advance() {},
      isBusy: () => false,
      draw() {},
    },
    audio: { unlock() {}, consume() {}, configure() {}, ui() {} },
    store: openStore(storage),
    show: (_, data) => void shown.push(data),
    readInput: () => input,
    pointer,
    stage,
  });
  game.openTitle();
  return { game, input, latest: () => shown[shown.length - 1] };
}
