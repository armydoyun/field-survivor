/** 설정 바꾸기: 고친 것을 저장하고 소리에 알린다. 화면은 부른 쪽(Game)이 다시 그린다. */
import type { SettingKey } from '../ui/view.ts';
import { adjustSetting, setSetting } from './adjust-setting.ts';
import type { Archive } from './archive.ts';
import type { AudioPort } from './ports.ts';

export class SettingsDesk {
  /** F9로 숨긴 상태. 그동안 소리도 멈춘다. */
  covered = false;
  private readonly archive: Archive;
  private readonly audio: AudioPort;

  constructor(archive: Archive, audio: AudioPort) {
    this.archive = archive;
    this.audio = audio;
    this.configure();
  }

  toggleSound(): void {
    const { settings } = this.archive.profile;
    settings.sound = !settings.sound;
    this.save();
  }

  adjust(key: SettingKey, direction: -1 | 0 | 1): void {
    adjustSetting(this.archive.profile, key, direction);
    this.save();
  }

  set(key: SettingKey, index: number): void {
    setSetting(this.archive.profile, key, index);
    this.save();
  }

  cover(covered: boolean): void {
    this.covered = covered;
    this.configure();
  }

  private save(): void {
    this.archive.update(() => {});
    this.configure();
  }

  private configure(): void {
    this.audio.configure(this.archive.profile.settings, this.covered);
  }
}
