/** 고르기 화면의 초상: 게임 안의 내 점(소품까지)을 크게 그린다. 라인 보일의 석 장은 아이콘처럼 옆으로 붙인다. 한 번 구운 것은 옮겨 찍는다. */
import { DEFAULT_SETTINGS } from '../data/settings.ts';
import { createRun } from '../sim/index.ts';
import type { CharacterId } from '../sim/types.ts';
import { drawDot } from './dot.ts';
import { inkOf } from './ink.ts';
import { createRedraws } from './redraws.ts';
import type { Scene } from './scene.ts';
import { createSprites, rescaleSprites } from './sprites.ts';

/** 초상 한 칸에 담는 게임 길이(px). 후광과 소품이 들어간다. */
const BOX = 48;
/** 소품이 위로 솟아 점을 조금 아래에 둔다. */
const DROP = 4;
const FRAMES = 3;
/** 라인 보일의 k번째 장이 나오는 연출 시각(boil.ts의 박자) */
const clockOf = (frame: number): number => (frame + 0.5) / 5;

interface Portrait {
  character: CharacterId;
  /** 논리 px */
  size: number;
}

/** 석 장을 처음부터 긋는다. 펜의 결을 입히느라 비싸다. */
function bake(canvas: HTMLCanvasElement, character: CharacterId, side: number): void {
  canvas.width = side * FRAMES;
  canvas.height = side;
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const sprites = createSprites();
  const zoom = side / BOX;
  rescaleSprites(sprites, zoom);
  const state = createRun({ seed: 1, characterId: character, meta: {} });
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
    pen.setTransform(zoom, 0, 0, zoom, frame * side + side / 2, side / 2 + DROP * zoom);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    drawDot({ ...scene, clock: clockOf(frame) }, { x: 0, y: 0 });
  }
}

export function createPortraits() {
  /** 구운 초상: 캐릭터 + 한 장의 픽셀 크기. 화면을 다시 만들 때마다 굽지 않는다. */
  const baked = new Map<string, HTMLCanvasElement>();
  const paint = (canvas: HTMLCanvasElement, { character, size }: Portrait, scale: number) => {
    const side = Math.max(1, Math.round(size * scale));
    const key = `${character},${side}`;
    let sheet = baked.get(key);
    if (!sheet) {
      sheet = document.createElement('canvas');
      bake(sheet, character, side);
      baked.set(key, sheet);
    }
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  };
  const redraws = createRedraws<Portrait>(paint);
  const { draw } = redraws;
  return {
    /** 배율이 바뀌면 구운 것을 버리고 새 크기로 굽는다. */
    resize(scale: number): void {
      baked.clear();
      redraws.resize(scale);
    },
    /** size는 논리 px. 라인 보일은 아이콘과 같은 규칙(ui/boil.css)을 탄다. */
    make(character: CharacterId, size: number): HTMLCanvasElement {
      const canvas = document.createElement('canvas');
      canvas.className = 'icon portrait';
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      draw(canvas, { character, size });
      return canvas;
    },
  };
}
