/** 마우스 · 손가락 읽기: 누르고 있으면 그쪽으로, 짧게 누르면 그 자리까지 가는 방향을 만든다. */
import { VIEW } from '../data/rules.ts';
import { walkStep } from '../sim/index.ts';
import type { GameState, Input, Point } from '../sim/types.ts';
import type { ToView } from './viewport.ts';

/** 이보다 짧게(ms) 눌렀다 떼면 그 자리까지 걸어간다. 길게 눌렀다 떼면 그 자리에서 멈춘다. */
const TAP = 250;
/** 몸에서 이만큼(px)까지는 캐릭터를 누른 것이다. 손가락은 더 두껍다. */
const BODY_MARGIN = { mouse: 8, touch: 24 } as const;
const LEFT = 1;

export interface PointerDeps {
  toView: ToView;
  /** 지금 움직일 수 있는 판. 판을 하는 화면이 아니면 null */
  playing(): Readonly<GameState> | null;
  now(): number;
}

export interface PointerControl {
  /** 이번 틱의 방향. 목적지에 닿았으면 목적지를 지운다. */
  read(): Input;
  /** 걸어가고 있는 자리(세계 좌표). 누르고 있는 동안에는 없다. */
  readonly goal: Readonly<Point> | null;
  /** 목적지만 버린다. 누르고 있는 것은 그대로다. */
  dropGoal(): void;
  /** 누른 것도 목적지도 버린다. 새로 눌러야 다시 움직인다. */
  release(): void;
}

interface Press {
  id: number;
  since: number;
  touch: boolean;
  /** 플레이어(화면 가운데)에서 누른 곳까지 */
  offset: Point;
  /** 마지막으로 누르거나 끌었을 때 그 아래에 있던 세계의 자리 */
  spot: Point;
}

const still = (): Input => ({ x: 0, y: 0 });

/** 카메라는 플레이어를 따라가므로 화면 가운데가 플레이어의 자리다. 흔들림은 무시한다. */
function aim(at: Point, { x, y }: Point): Pick<Press, 'offset' | 'spot'> {
  const offset = { x: at.x - VIEW.width / 2, y: at.y - VIEW.height / 2 };
  return { offset, spot: { x: x + offset.x, y: y + offset.y } };
}

function onBody({ offset, touch }: Press, run: Readonly<GameState>): boolean {
  const margin = touch ? BODY_MARGIN.touch : BODY_MARGIN.mouse;
  return Math.hypot(offset.x, offset.y) <= run.player.radius + margin;
}

function listen(target: EventTarget, on: Record<string, (event: PointerEvent) => void>): void {
  for (const [type, react] of Object.entries(on)) {
    target.addEventListener(type, (event) => react(event as PointerEvent));
  }
}

export function createPointer(target: EventTarget, deps: PointerDeps): PointerControl {
  let press: Press | null = null;
  let goal: Point | null = null;
  const at = ({ clientX, clientY }: PointerEvent) => deps.toView(clientX, clientY);

  function release(): void {
    press = null;
    goal = null;
  }

  function lift(): void {
    const run = deps.playing();
    if (press && run && deps.now() - press.since < TAP && !onBody(press, run)) {
      goal = press.spot;
    }
    press = null;
  }

  function down(event: PointerEvent): void {
    const run = deps.playing();
    const onButton = (event.target as Partial<Element> | null)?.closest?.('button');
    if (press || !run || event.button !== 0 || onButton) return;
    goal = null;
    const touch = event.pointerType === 'touch';
    press = { id: event.pointerId, since: deps.now(), touch, ...aim(at(event), run.player) };
  }

  function move(event: PointerEvent): void {
    const run = deps.playing();
    if (!press || !run || event.pointerId !== press.id) return;
    // 창 밖에서 떼었거나 다른 버튼을 함께 누른 채 왼쪽만 떼면 pointerup이 오지 않는다.
    if ((event.buttons & LEFT) === 0) lift();
    else Object.assign(press, aim(at(event), run.player));
  }

  listen(target, {
    pointerdown: down,
    pointermove: move,
    pointerup: ({ pointerId }) => {
      if (pointerId === press?.id) lift();
    },
    pointercancel: ({ pointerId }) => {
      if (pointerId === press?.id) press = null;
    },
  });

  return {
    read() {
      const run = deps.playing();
      if (!run) return still();
      if (press) return onBody(press, run) ? still() : { ...press.offset };
      if (!goal) return still();
      const gap = { x: goal.x - run.player.x, y: goal.y - run.player.y };
      // 한 걸음 안이면 다 온 것이다. 지나쳤다 돌아오며 떨지 않는다.
      if (Math.hypot(gap.x, gap.y) > walkStep(run)) return gap;
      goal = null;
      return still();
    },
    get goal() {
      return goal;
    },
    dropGoal() {
      goal = null;
    },
    release,
  };
}
