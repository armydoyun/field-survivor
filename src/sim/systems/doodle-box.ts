/** 낙서 상자: 놓기 · 남은 시간 · 올가미로 열기(UPDATE-9.md 3 · 7절). */
import { BOX } from '../../data/events.ts';
import { TICK } from '../../data/rules.ts';
import { containsCircle } from '../geometry.ts';
import type { DoodleBox, GameState, Point, SimContext } from '../types.ts';
import { dropItem } from './items.ts';

function announce(state: GameState, phase: 'drop' | 'open' | 'gone', { x, y }: Point): void {
  state.events.push({ type: 'box', phase, x, y });
}

/** 내 점 둘레의 타원 위에 하나 놓는다. */
function place({ state, random }: SimContext): void {
  const angle = random() * Math.PI * 2;
  const reach = BOX.near + random() * (BOX.far - BOX.near);
  const box: DoodleBox = {
    id: state.nextId,
    x: state.player.x + Math.cos(angle) * reach,
    y: state.player.y + Math.sin(angle) * reach * BOX.squash,
    left: BOX.life,
  };
  state.nextId += 1;
  state.boxes.push(box);
  announce(state, 'drop', box);
}

/** 시간이 다 된 것을 지우고, 밀린 것을 하나 놓는다. 보스가 살아 있거나 지면 사건 중이면 기다린다. */
export function updateBoxes(ctx: SimContext): void {
  const { state } = ctx;
  for (const box of state.boxes) box.left -= TICK;
  for (const box of state.boxes) if (box.left <= 0) announce(state, 'gone', box);
  state.boxes = state.boxes.filter((box) => box.left > 0);
  const { director } = state;
  if (director.boxesDue === 0 || state.challenges.length > 0) return;
  if (state.enemies.some(({ rank }) => rank === 'boss')) return;
  place(ctx);
  director.boxesDue -= 1;
  director.boxed += 1;
}

/** 고리가 통째로 감싼 상자를 열고, 그 자리에 문구 아이템을 놓는다. */
export function openBoxes(state: GameState, loop: readonly Point[]): void {
  if (state.boxes.length === 0) return;
  const opened = state.boxes.filter((box) => containsCircle(box, BOX.radius, loop));
  state.boxes = state.boxes.filter((box) => !opened.includes(box));
  for (const box of opened) {
    announce(state, 'open', box);
    dropItem(state, box.x, box.y);
  }
}
