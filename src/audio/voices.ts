/** 같은 소리의 동시 재생 수와 간격, 전체 동시 재생 수를 제한한다. 시간은 소리 시계(초)다. */

export interface VoiceRule {
  /** 같은 소리가 동시에 울릴 수 있는 수 */
  max: number;
  /** 같은 소리 사이의 최소 간격(초) */
  gap: number;
  /** 중요한 소리. 전체 제한에 밀리지 않는다. */
  vital?: boolean;
}

export const TOTAL_VOICES = 10;

export interface VoiceGate {
  /** 지금 name을 length초 동안 내도 되면 자리를 잡고 true */
  take(name: string, now: number, length: number, rule: VoiceRule): boolean;
  clear(): void;
}

export function createVoiceGate(total: number = TOTAL_VOICES): VoiceGate {
  let playing: { name: string; from: number; until: number }[] = [];
  return {
    take(name, now, length, rule) {
      playing = playing.filter((voice) => voice.until > now);
      const same = playing.filter((voice) => voice.name === name);
      if (same.length >= rule.max) return false;
      if (same.some((voice) => now - voice.from < rule.gap)) return false;
      if (!rule.vital && playing.length >= total) return false;
      playing.push({ name, from: now, until: now + length });
      return true;
    },
    clear() {
      playing = [];
    },
  };
}
