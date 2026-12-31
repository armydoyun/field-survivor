/** 키보드와 포인터를 한 방향으로 합친다. 이동 키가 이긴다. */
import type { Input } from '../sim/types.ts';
import type { Keyboard } from './keyboard.ts';
import type { PointerControl } from './pointer.ts';

export interface Steering {
  read(): Input;
  release(): void;
}

export function createSteering(keyboard: Keyboard, pointer: PointerControl): Steering {
  return {
    read() {
      const keys = keyboard.read();
      if (keys.x === 0 && keys.y === 0) return pointer.read();
      pointer.release();
      return keys;
    },
    release() {
      keyboard.release();
      pointer.release();
    },
  };
}
