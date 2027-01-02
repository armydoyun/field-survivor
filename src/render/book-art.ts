/** 쪽지(와 도감)의 적 · 보스 그림: 게임의 drawBody를 그대로 쓴다. 라인 보일의 석 장은 아이콘처럼 옆으로 붙인다. */
import { BOSSES } from '../data/bosses.ts';
import { ENEMIES } from '../data/enemies.ts';
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import { createRun } from '../sim/index.ts';
import type { Enemy, FoeId, Mark } from '../sim/types.ts';
import { drawBody } from './enemies.ts';
import { drawManuscriptMarks } from './manuscript-marks.ts';
import { inkOf } from './ink.ts';
import { COLOR } from './palette.ts';
import { createRedraws } from './redraws.ts';
import type { Scene } from './scene.ts';
import { createSprites, rescaleSprites } from './sprites.ts';
import { drawStaffMarks } from './staff-marks.ts';

const FRAMES = 3;
/** 그림 한 칸에 담는 길이(반지름의 배수). 괄호 · 뚜껑이 들어간다. 기둥이 있는 것은 넓다. */
const BOX = 4;
const WIDE: Partial<Record<FoeId, number>> = { note: 5, pair: 5.9 };
/** 위로 솟은 것(기둥 · 느낌표)이 있는 적은 몸을 아래로 내린다(반지름의 배수). */
const DROP: Partial<Record<FoeId, number>> = { note: 1.1, pair: 1.1, bang: 0.6, metronome: 0.4 };
/** 쌍음표의 두 머리: 가운데에서 떨어진 거리(반지름의 배수). 판에서보다 붙여 그린다. */
const HEADS = { x: 1.5, y: 0.25 } as const;
/** 라인 보일의 k번째 장이 나오는 연출 시각(boil.ts의 박자) */
const clockOf = (frame: number): number => (frame + 0.5) / 5;

/** 그림에 세울 몸들. 쌍음표는 둘, 나머지는 하나. 표시(괄호 · 눈 · 보)를 긋는 데 필요한 칸만 채운다. */
function posed(foe: FoeId, radius: number): Enemy[] {
  const sides = foe === 'pair' ? [-1, 1] : [0];
  return sides.map((side, index) => {
    const x = side * HEADS.x * radius;
    const y = -side * HEADS.y * radius;
    const mate = foe === 'pair' ? 1 - index : undefined;
    const body = { id: index, type: foe, radius, angle: 0, x, y, px: x, py: y, hp: 1, mate };
    return { ...body, memory: { side, lead: 1 } } as unknown as Enemy;
  });
}

interface Picture {
  foe: FoeId;
  /** 논리 px */
  size: number;
}

function bake(canvas: HTMLCanvasElement, foe: FoeId, side: number): void {
  canvas.width = side * FRAMES;
  canvas.height = side;
  const pen = canvas.getContext('2d');
  const data = [...ENEMIES, ...BOSSES].find((item) => item.id === foe);
  if (!pen || !data) return;
  const sprites = createSprites();
  const zoom = side / (data.radius * (WIDE[foe] ?? BOX));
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
  state.enemies = posed(foe, data.radius);
  for (let frame = 0; frame < FRAMES; frame += 1) {
    // 구운 그림을 찍는 blit은 캔버스의 변환 대신 이 원점을 쓴다.
    sprites.originX = (frame * side + side / 2) / zoom;
    sprites.originY = side / 2 / zoom + (DROP[foe] ?? 0) * data.radius;
    pen.setTransform(zoom, 0, 0, zoom, sprites.originX * zoom, sprites.originY * zoom);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    const beat = { ...scene, clock: clockOf(frame) };
    if (foe === 'pair') drawStaffMarks(beat);
    for (const body of state.enemies) {
      const at: Mark = body;
      drawBody(beat, foe, at, 0, COLOR.ink);
      // blit이 변환을 되돌려 놓은 뒤에 덧그린다.
      drawManuscriptMarks(beat, body, body, COLOR.ink);
    }
  }
}

export function createFoeArt() {
  /** 구운 그림: 적 + 한 장의 픽셀 크기 */
  const baked = new Map<string, HTMLCanvasElement>();
  const redraws = createRedraws<Picture>((canvas, { foe, size }, scale) => {
    const side = Math.max(1, Math.round(size * scale));
    const key = `${foe},${side}`;
    let sheet = baked.get(key);
    if (!sheet) {
      sheet = document.createElement('canvas');
      bake(sheet, foe, side);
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
    /** size는 논리 px. 라인 보일은 아이콘과 같은 규칙(ui/boil.css)을 탄다. */
    make(foe: FoeId, size: number): HTMLCanvasElement {
      const canvas = document.createElement('canvas');
      canvas.className = 'icon';
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      redraws.draw(canvas, { foe, size });
      return canvas;
    },
  };
}
