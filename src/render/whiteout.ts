/** 수정액: 흰 수정 테이프 띠가 왼쪽에서 오른쪽으로 훑고 지나간다. */
import { VIEW } from '../data/rules.ts';
import type { FoeId, Mark, Point } from '../sim/types.ts';
import { drawFoe } from './enemies.ts';
import { stampItem } from './item-art.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { jitter, polygonPath } from './sketch.ts';

const TOTAL = 0.5;
/** 끝에서 끝까지 훑는 시간. 나머지는 옅어진다. */
const SWEEP = 0.36;
const STRIPS = 4;
/** 띠 앞을 밀고 가는 병의 크기(바닥의 아이템의 배) */
const BOTTLE = 2.2;
/** 띠마다 앞선 거리가 다르다(px). */
const LEAD = [0, 36, 14, 26] as const;

/** 지워진 적의 마지막 모습. 띠가 덮기 전까지 보인다. */
export interface Erased extends Mark {
  foe: FoeId;
  seed: number;
}

export interface Whiteout {
  age: number;
  ghosts: Erased[];
}

export function advanceWhiteout(whiteout: Whiteout | null, dt: number): Whiteout | null {
  if (!whiteout) return null;
  whiteout.age += dt;
  return whiteout.age < TOTAL ? whiteout : null;
}

/** 끝이 들쭉날쭉한 수정 테이프 한 줄 */
function stripPath(scene: Scene, index: number, from: number, to: number): void {
  const top = scene.camera.y - VIEW.height / 2 + (index * VIEW.height) / STRIPS + 4;
  const height = VIEW.height / STRIPS - 10;
  const ragged = (step: number) => to + jitter(index * 7 + step) * 9;
  const points: Point[] = [
    { x: from, y: top + jitter(index) * 3 },
    { x: (from + to) / 2, y: top + jitter(index + 1) * 4 },
    { x: ragged(0), y: top + 2 },
    { x: ragged(1), y: top + height / 3 },
    { x: ragged(2), y: top + (height * 2) / 3 },
    { x: ragged(3), y: top + height - 2 },
    { x: (from + to) / 2, y: top + height + jitter(index + 2) * 4 },
    { x: from, y: top + height + jitter(index + 3) * 3 },
  ];
  polygonPath(scene.pen, points);
}

/** '이펙트 줄이기': 옅게 한 번 덮는다. */
function drawCover(scene: Scene, age: number): void {
  const { pen, camera } = scene;
  pen.save();
  pen.globalAlpha = 0.35 * Math.sin((Math.PI * age) / TOTAL);
  pen.fillStyle = COLOR.paperBright;
  pen.fillRect(camera.x - VIEW.width / 2, camera.y - VIEW.height / 2, VIEW.width, VIEW.height);
  pen.restore();
}

export function drawWhiteout(scene: Scene, whiteout: Whiteout | null): void {
  if (!whiteout) return;
  const { age, ghosts } = whiteout;
  if (scene.settings.reducedEffects) {
    drawCover(scene, age);
    return;
  }
  const { pen, camera } = scene;
  const left = camera.x - VIEW.width / 2 - 20;
  const front = left + (VIEW.width + 40) * Math.min(1, age / SWEEP);
  for (const ghost of ghosts) {
    if (ghost.x > front) drawFoe(scene, ghost.foe, ghost, ghost.seed);
  }
  const alpha = Math.min(1, (TOTAL - age) / (TOTAL - SWEEP));
  pen.save();
  pen.fillStyle = COLOR.paperBright;
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 1;
  for (let index = 0; index < STRIPS; index += 1) {
    stripPath(scene, index, left, front + LEAD[index]);
    pen.globalAlpha = alpha * 0.82;
    pen.fill();
    pen.globalAlpha = alpha * 0.45;
    pen.stroke();
  }
  pen.globalAlpha = alpha;
  pen.translate(front + 30, camera.y);
  stampItem(scene, 'whiteout', 0, BOTTLE);
  pen.restore();
}
