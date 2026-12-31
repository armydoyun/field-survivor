/** 설정 한 칸을 바꾼다(켜고 끄기 · 음량 · 피해 숫자 · 선 색). 칸마다 선택지가 몇 번째인지로 다룬다. */
import { INKS } from '../data/inks.ts';
import type { Settings } from '../data/settings.ts';
import type { SettingKey } from '../ui/view.ts';
import type { Profile } from './profile.ts';
import { unlockedInks } from './unlocks.ts';

/** 음량이 한 번에 움직이는 칸 수(10칸 = 100%) */
const VOLUME_STEPS = 10;

/** 지금 고른 것이 몇 번째인가 */
function indexOf(settings: Readonly<Settings>, key: SettingKey): number {
  if (key === 'volume') return Math.round(settings.volume * VOLUME_STEPS);
  if (key === 'ink') return INKS.findIndex((ink) => ink.id === settings.ink);
  if (key === 'damageNumbers') return settings.damageNumbers ? (settings.allNumbers ? 2 : 1) : 0;
  return settings[key] ? 1 : 0;
}

/** 고를 수 있는 수. 선 색은 도장 수의 순서로 풀리므로 앞에서부터 센다. */
function countOf(profile: Profile, key: SettingKey): number {
  if (key === 'volume') return VOLUME_STEPS + 1;
  if (key === 'ink') return unlockedInks(profile).length;
  return key === 'damageNumbers' ? 3 : 2;
}

/** index번째 선택지로 바로 바꾼다. 없는 것이나 잠긴 것이면 그대로 둔다. */
export function setSetting(profile: Profile, key: SettingKey, index: number): void {
  const { settings } = profile;
  if (!Number.isInteger(index) || index < 0 || index >= countOf(profile, key)) return;
  if (key === 'volume') settings.volume = index / VOLUME_STEPS;
  else if (key === 'ink') settings.ink = INKS[index].id;
  else if (key === 'damageNumbers') {
    settings.damageNumbers = index > 0;
    settings.allNumbers = index === 2;
  } else settings[key] = index === 1;
}

/** 옆의 선택지로 옮긴다. direction 0은 Enter · 클릭이고 끝에서 처음으로 돈다. */
export function adjustSetting(profile: Profile, key: SettingKey, direction: -1 | 0 | 1): void {
  const count = countOf(profile, key);
  const next = indexOf(profile.settings, key) + (direction || 1);
  // 좌우 키는 끝에서 멈춘다. 선 색만 좌우로도 돈다.
  const turns = direction === 0 || key === 'ink';
  const index = turns ? (next + count) % count : Math.min(count - 1, Math.max(0, next));
  setSetting(profile, key, index);
}
