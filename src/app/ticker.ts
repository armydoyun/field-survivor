/** 실제 시간을 고정 간격(1/60초) 틱으로 나눈다. 올가미 순간의 멈칫도 여기서 한다. */
import { TICK } from '../data/rules.ts';

/** 한 프레임이 아무리 늦어도 이만큼만 따라잡는다(초). */
export const MAX_FRAME = 0.1;
/** 60Hz 화면의 작은 흔들림을 한 틱으로 맞추는 폭. 두 틱과 영 틱이 번갈아 나오는 떨림을 막는다. */
const SNAP = 0.002;
/** 올가미로 지웠을 때 잠깐 멈추는 시간 */
const FREEZE = { base: 0.045, perKill: 0.007, max: 0.11 } as const;

/** 실제 시간을 정해진 간격의 틱으로 나눈다. */
export class Ticker {
  /** 아직 규칙에 쓰지 않은 실제 시간 */
  private owed = 0;
  private frozen = 0;

  reset(): void {
    this.owed = 0;
    this.frozen = 0;
  }

  /** 직전 틱에서 다음 틱까지 얼마나 왔는가(0 ~ 1) */
  get alpha(): number {
    return Math.min(1, this.owed / TICK);
  }

  freeze(kills: number): void {
    this.frozen = Math.min(FREEZE.max, FREEZE.base + FREEZE.perKill * kills);
  }

  /** tick이 false를 돌려주거나 멈칫하면 그만둔다. */
  advance(dt: number, tick: () => boolean): void {
    if (this.frozen > 0) {
      this.frozen -= dt;
      return;
    }
    this.owed += Math.abs(dt - TICK) < SNAP ? TICK : dt;
    let going = true;
    // 더해 온 오차로 한 틱이 밀리지 않게 아주 작은 여유를 둔다.
    while (going && this.owed >= TICK - 1e-9 && this.frozen <= 0) {
      this.owed = Math.max(0, this.owed - TICK);
      going = tick();
    }
  }
}
