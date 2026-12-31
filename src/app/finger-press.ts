/** 손가락 · 펜으로 누른 것: 조이스틱으로 움직이고, 두 번 톡 치면 그 자리까지 걸어간다. */
import type { GameState, Point } from '../sim/types.ts';
import type { DoubleTap } from './double-tap.ts';
import { placeStick, pushStick, stickInput } from './joystick.ts';
import type { Press } from './press.ts';
import { fromPlayer, spotAt } from './viewport.ts';
import type { ToView } from './viewport.ts';

export interface FingerPressDeps {
  toView: ToView;
  now(): number;
  taps: DoubleTap;
}

export function pressFinger(
  { toView, now, taps }: FingerPressDeps,
  at: Point,
  { player }: Readonly<GameState>,
): Press {
  const down = now();
  const spot = spotAt(fromPlayer(toView(at.x, at.y)), player);
  const stick = placeStick(at);
  return {
    stick,
    drag: (to) => pushStick(stick, to),
    read: () => stickInput(stick),
    lift: () => (taps.lift({ at, down, up: now(), pushed: stick.pushed }) ? spot : null),
  };
}
