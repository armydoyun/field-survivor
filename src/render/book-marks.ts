/** 도감의 상태 표시 · 문구 아이템 그림: 게임의 그리기 코드를 그대로 쓴다. 라인 보일의 석 장은 옆으로 붙인다. */
import { enemyData } from '../data/enemies.ts';
import type { FoeStatusId, ItemId, MyStatusId } from '../data/schema.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import { FOE_STATUSES } from '../data/statuses.ts';
import type { StatusSlot } from '../data/statuses.ts';
import { createRun } from '../sim/index.ts';
import type { Enemy } from '../sim/types.ts';
import { drawDot } from './dot.ts';
import { drawBody } from './enemies.ts';
import { inkOf } from './ink.ts';
import { stampItem } from './item-art.ts';
import { COLOR } from './palette.ts';
import { createRedraws } from './redraws.ts';
import type { Scene } from './scene.ts';
import { createSprites, rescaleSprites } from './sprites.ts';
import { drawFoeStatuses, drawMyStatuses } from './status/index.ts';

export type MarkId = FoeStatusId | MyStatusId | ItemId;

const FRAMES = 3;
/** 그림 한 칸에 담는 게임 길이(px) */
const BOX = 48;
const clockOf = (frame: number): number => (frame + 0.5) / 5;
const ITEM_IDS: readonly string[] = ['candy', 'broom', 'whiteout'] satisfies ItemId[];

/** 모든 표시가 붙은 먼지 하나. 그중 하나만 골라 그린다. */
function marked(): Enemy {
  const { radius } = enemyData('dust');
  const memory = { slowed: 0, checked: 10, hushed: 10 };
  const body = { id: 1, type: 'dust', radius, angle: 0, x: 0, y: 0, px: 0, py: 0, hp: 1 };
  return { ...body, memory, stun: 1 } as unknown as Enemy;
}

const slotOf = (id: FoeStatusId): StatusSlot[] => [FOE_STATUSES[id].slot];

function paint(scene: Scene, id: MarkId): void {
  if (ITEM_IDS.includes(id)) {
    stampItem(scene, id as ItemId, 1, 1);
    return;
  }
  const at = { x: 0, y: 0 };
  if (id === 'fast') {
    const { player } = scene.state;
    Object.assign(player, { haste: 10, facing: { x: 1, y: 0 } });
    drawMyStatuses(scene, at);
    drawDot(scene, at);
    return;
  }
  const enemy = marked();
  const slot = slotOf(id as FoeStatusId);
  // 발밑 자국은 몸 아래에 깔린다.
  if (slot[0] === 'feet') drawFoeStatuses(scene, enemy, at, slot);
  drawBody(scene, 'dust', enemy, 0, COLOR.ink);
  if (slot[0] !== 'feet') drawFoeStatuses(scene, enemy, at, slot);
}

function bake(canvas: HTMLCanvasElement, id: MarkId, side: number): void {
  canvas.width = side * FRAMES;
  canvas.height = side;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const sprites = createSprites();
  const zoom = side / BOX;
  rescaleSprites(sprites, zoom);
  const state = createRun({ seed: 1, characterId: 'clerk', meta: {} });
  const scene: Omit<Scene, 'clock'> = {
    pen,
    sprites,
    state,
    settings: DEFAULT_SETTINGS,
    alpha: 1,
    ink: inkOf(DEFAULT_SETTINGS.ink),
    camera: { x: 0, y: 0 },
  };
  for (let frame = 0; frame < FRAMES; frame += 1) {
    // 구운 그림을 찍는 blit은 캔버스의 변환 대신 이 원점을 쓴다.
    sprites.originX = (frame * side + side / 2) / zoom;
    sprites.originY = side / 2 / zoom;
    pen.setTransform(zoom, 0, 0, zoom, sprites.originX * zoom, sprites.originY * zoom);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    paint({ ...scene, clock: clockOf(frame) }, id);
  }
}

interface Picture {
  id: MarkId;
  /** 논리 px */
  size: number;
}

export function createMarkArt() {
  const baked = new Map<string, HTMLCanvasElement>();
  const redraws = createRedraws<Picture>((canvas, { id, size }, scale) => {
    const side = Math.max(1, Math.round(size * scale));
    const key = `${id},${side}`;
    let sheet = baked.get(key);
    if (!sheet) {
      sheet = document.createElement('canvas');
      bake(sheet, id, side);
      baked.set(key, sheet);
    }
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  });
  return {
    resize(scale: number): void {
      baked.clear();
      redraws.resize(scale);
    },
    make(id: MarkId, size: number): HTMLCanvasElement {
      const canvas = document.createElement('canvas');
      canvas.className = 'icon';
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      redraws.draw(canvas, { id, size });
      return canvas;
    },
  };
}
