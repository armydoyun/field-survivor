/** 마우스 · 손가락 읽기: 누른 것 하나와 걸어갈 목적지를 들고 방향을 만든다. 누른 것의 셈은 mouse-press · finger-press에 있다. */
import { walkStep } from '../sim/index.ts';
import type { GameState, Input, Point } from '../sim/types.ts';
import { createDoubleTap } from './double-tap.ts';
import { pressFinger } from './finger-press.ts';
import type { Stick } from './joystick.ts';
import { pressMouse } from './mouse-press.ts';
import { still } from './press.ts';
import type { Press } from './press.ts';
import type { ToView } from './viewport.ts';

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
  /** 손가락을 대고 있는 동안의 조이스틱(창의 좌표) */
  readonly stick: Readonly<Stick> | null;
  /** 목적지만 버린다. 누르고 있는 것은 그대로다. */
  dropGoal(): void;
  /** 누른 것도 목적지도 버린다. 새로 눌러야 다시 움직인다. */
  release(): void;
}

function listen(target: EventTarget, on: Record<string, (event: PointerEvent) => void>): void {
  for (const [type, react] of Object.entries(on)) {
    target.addEventListener(type, (event) => react(event as PointerEvent));
  }
}

const byFinger = ({ pointerType }: PointerEvent): boolean =>
  pointerType === 'touch' || pointerType === 'pen';

/** 목적지 쪽. 한 걸음 안이면 다 온 것이라 null이다. 지나쳤다 돌아오며 떨지 않는다. */
function wayTo(goal: Point, run: Readonly<GameState>): Input | null {
  const gap = { x: goal.x - run.player.x, y: goal.y - run.player.y };
  return Math.hypot(gap.x, gap.y) > walkStep(run) ? gap : null;
}

export function createPointer(target: EventTarget, deps: PointerDeps): PointerControl {
  let press: (Press & { id: number }) | null = null;
  let goal: Point | null = null;
  const taps = createDoubleTap();
  const at = ({ clientX, clientY }: PointerEvent): Point => ({ x: clientX, y: clientY });

  function release(): void {
    press = null;
    goal = null;
    taps.forget();
  }

  function lift(): void {
    const run = deps.playing();
    if (press && run) goal = press.lift(run);
    press = null;
  }

  function down(event: PointerEvent): void {
    const run = deps.playing();
    const onButton = (event.target as Partial<Element> | null)?.closest?.('button');
    if (press || !run || event.button !== 0 || onButton) return;
    goal = null;
    const start = byFinger(event) ? pressFinger : pressMouse;
    press = { id: event.pointerId, ...start({ ...deps, taps }, at(event), run) };
  }

  function move(event: PointerEvent): void {
    const run = deps.playing();
    if (!press || !run || event.pointerId !== press.id) return;
    // 창 밖에서 떼었거나 다른 버튼을 함께 누른 채 왼쪽만 떼면 pointerup이 오지 않는다.
    if ((event.buttons & LEFT) === 0) lift();
    else press.drag(at(event), run);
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
      if (press) return press.read(run);
      if (!goal) return still();
      const way = wayTo(goal, run);
      if (!way) goal = null;
      return way ?? still();
    },
    get goal() {
      return goal;
    },
    get stick() {
      return press?.stick ?? null;
    },
    dropGoal() {
      goal = null;
    },
    release,
  };
}
