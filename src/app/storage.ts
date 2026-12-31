/** 저장 장치. 쓸 수 없어도 게임은 돌아가야 하므로 모든 접근을 감싼다. */
import { parseProfile } from './profile-parse.ts';
import { VERSION } from './profile.ts';
import type { Profile } from './profile.ts';

/** 이전 게임의 키(field-survivor.v1)는 읽지도 지우지도 않는다. */
export const SAVE_KEY = 'margin.v1';
/** 하던 판. 기록과 따로 두어 한쪽이 깨져도 다른 쪽은 남는다. */
export const RUN_KEY = 'margin.v1.run';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface SaveStore {
  load(): Profile;
  /** 다른 탭이 그사이에 바꾼 기록. 읽을 것이 없으면 null */
  reload(): Profile | null;
  save(profile: Profile): void;
  /** 저장된 판의 글(app/saved-run.ts) */
  readRun(): string | null;
  /** 못 썼으면 false. 기록은 쓸 수 있는데 판만 자리가 모자랄 수 있어 persistent와 따로다. */
  writeRun(text: string): boolean;
  clearRun(): void;
  /** 기록을 마지막으로 읽고 쓴 것이 성공했는가 */
  readonly persistent: boolean;
}

export function openStore(storage: StorageLike | null): SaveStore {
  let persistent = storage !== null;
  return {
    get persistent() {
      return persistent;
    },
    load() {
      try {
        return parseProfile(storage?.getItem(SAVE_KEY) ?? null);
      } catch {
        persistent = false;
        return parseProfile(null);
      }
    },
    reload() {
      // 마지막 쓰기가 실패했으면 저장 장치의 것이 더 옛것이다.
      if (!persistent) return null;
      try {
        const raw = storage?.getItem(SAVE_KEY) ?? null;
        return raw === null ? null : parseProfile(raw);
      } catch {
        return null;
      }
    },
    save(profile) {
      if (!storage) return;
      try {
        storage.setItem(SAVE_KEY, JSON.stringify({ version: VERSION, ...profile }));
        persistent = true;
      } catch {
        persistent = false;
      }
    },
    readRun() {
      try {
        return storage?.getItem(RUN_KEY) ?? null;
      } catch {
        return null;
      }
    },
    writeRun(text) {
      try {
        storage?.setItem(RUN_KEY, text);
        return storage !== null;
      } catch {
        return false;
      }
    },
    clearRun() {
      try {
        storage?.removeItem(RUN_KEY);
      } catch {
        // 지우지 못해도 골드를 준 판의 id가 기록에 남아 두 번 받지 못한다.
      }
    },
  };
}

/** 막힌 환경에서는 localStorage를 읽는 것만으로도 예외가 난다. */
export function browserStorage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
