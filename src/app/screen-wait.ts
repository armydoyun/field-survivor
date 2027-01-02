/** 판이 멈춘 뒤, 연출을 보여 주고 나서 어느 화면을 띄울지. */
import { BOSS_EXIT } from '../data/events.ts';
import type { GameState } from '../sim/types.ts';

/** 올가미 연출을 보여 주느라 카드가 기다리는 최대 시간 */
const CHOICE_WAIT = 0.65;
const RESULT_WAIT = 0.7;

/**
 * waited는 멈추고 지난 시간, busy는 가리면 안 되는 연출이 도는가. 아직이면 null.
 * 이겼으면 마지막 보스가 다 지워진 뒤에 결과를 띄운다. 정산은 이미 끝났다.
 */
export function screenDue(
  status: GameState['status'],
  waited: number,
  busy: boolean,
): 'choice' | 'result' | null {
  if (status === 'choosing') return !busy || waited >= CHOICE_WAIT ? 'choice' : null;
  return waited >= (status === 'won' ? BOSS_EXIT.time : RESULT_WAIT) ? 'result' : null;
}

/** 멈추고 지난 시간을 세어 가며 위의 것을 묻는다. 화면이 바뀌면 다시 센다. */
export class ScreenWait {
  private waited = 0;

  reset(): void {
    this.waited = 0;
  }

  due(status: GameState['status'], dt: number, busy: boolean): 'choice' | 'result' | null {
    this.waited += dt;
    return screenDue(status, this.waited, busy);
  }
}
