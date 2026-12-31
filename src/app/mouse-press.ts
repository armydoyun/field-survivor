/** 마우스로 누른 것: 캐릭터에서 누른 쪽으로 가고, 짧게 눌렀다 떼면 그 자리까지 걸어간다. */
import type { GameState, Point } from '../sim/types.ts';
import { still } from './press.ts';
import type { Press } from './press.ts';
import { fromPlayer, spotAt } from './viewport.ts';
import type { ToView } from './viewport.ts';

/** 이보다 짧게(ms) 눌렀다 떼면 그 자리까지 걸어간다. 길게 눌렀다 떼면 그 자리에서 멈춘다. */
const TAP = 250;

export interface MousePressDeps {
  toView: ToView;
  now(): number;
  /** 몸에서 이만큼(px)까지는 캐릭터를 누른 것이다. */
  margin: number;
}

export function pressMouse(
  { toView, now, margin }: MousePressDeps,
  at: Point,
  run: Readonly<GameState>,
): Press {
  const since = now();
  // 플레이어에서 누른 곳까지와, 마지막으로 누르거나 끌었을 때 그 아래에 있던 세계의 자리
  let offset = fromPlayer(toView(at.x, at.y));
  let spot = spotAt(offset, run.player);
  const onBody = ({ player }: Readonly<GameState>) =>
    Math.hypot(offset.x, offset.y) <= player.radius + margin;
  return {
    drag(to, { player }) {
      offset = fromPlayer(toView(to.x, to.y));
      spot = spotAt(offset, player);
    },
    read: (current) => (onBody(current) ? still() : { ...offset }),
    lift: (current) => (now() - since < TAP && !onBody(current) ? spot : null),
  };
}
