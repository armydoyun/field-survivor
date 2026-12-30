/** 저장 장치. 쓸 수 없어도 게임은 돌아가야 하므로 모든 접근을 감싼다. */
import { parseProfile, VERSION } from './profile.ts';
import type { Profile } from './profile.ts';

/** 이전 게임의 키(field-survivor.v1)는 읽지도 지우지도 않는다. */
export const SAVE_KEY = 'margin.v1';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export interface ProfileStore {
  load(): Profile;
  save(profile: Profile): void;
  /** 마지막으로 읽고 쓴 것이 성공했는가 */
  readonly persistent: boolean;
}

export function openStore(storage: StorageLike | null): ProfileStore {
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
    save(profile) {
      if (!storage) return;
      try {
        storage.setItem(SAVE_KEY, JSON.stringify({ version: VERSION, ...profile }));
        persistent = true;
      } catch {
        persistent = false;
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
