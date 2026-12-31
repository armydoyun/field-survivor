/** 설정 한 칸을 바꾼다(켜고 끄기 · 음량 · 피해 숫자 · 선 색). */
import { unlockedInks } from './unlocks.ts';
import type { Profile } from './profile.ts';
import type { Settings } from '../data/settings.ts';
import type { SettingKey } from '../ui/view.ts';

/** 음량이 한 번에 움직이는 칸 수(10칸 = 100%) */
const VOLUME_STEPS = 10;

/** 끔 → 큰 적만 → 전부 */
function adjustNumbers(settings: Settings, direction: -1 | 0 | 1): void {
  const now = settings.damageNumbers ? (settings.allNumbers ? 2 : 1) : 0;
  const next = direction === 0 ? (now + 1) % 3 : Math.min(2, Math.max(0, now + direction));
  settings.damageNumbers = next > 0;
  settings.allNumbers = next === 2;
}

/** 설정 한 줄을 바꾼다. direction 0은 Enter · 클릭이다. */
export function adjustSetting(profile: Profile, key: SettingKey, direction: -1 | 0 | 1): void {
  const { settings } = profile;
  if (key === 'volume') {
    const step = Math.round(settings.volume * VOLUME_STEPS) + (direction || 1);
    // Enter · 클릭은 끝에서 처음으로 돌고, 좌우 키는 끝에서 멈춘다.
    const wrapped = direction === 0 && step > VOLUME_STEPS ? 0 : step;
    settings.volume = Math.min(VOLUME_STEPS, Math.max(0, wrapped)) / VOLUME_STEPS;
  } else if (key === 'ink') {
    const inks = unlockedInks(profile).map((ink) => ink.id);
    const next = inks.indexOf(settings.ink) + (direction || 1);
    settings.ink = inks[(next + inks.length) % inks.length];
  } else if (key === 'damageNumbers') {
    adjustNumbers(settings, direction);
  } else {
    settings[key] = direction === 0 ? !settings[key] : direction > 0;
  }
}
