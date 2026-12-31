/** 카드와 HUD에 쓰는 아이콘의 입구. 화면 배율에 맞는 해상도로 그린다. */
import type { Choice } from '../../sim/types.ts';
import { EVOLUTION_ICONS } from './evolutions.ts';
import { ICON_BOX, paintDrawing } from './layers.ts';
import type { Drawing } from './layers.ts';
import { bendOf, roughenCanvas } from '../pen-sprite.ts';
import { PASSIVE_ICONS } from './passives.ts';
import { GOLD_ICON, HEAL_ICON } from './rests.ts';
import { WEAPON_ICONS } from './weapons.ts';

export function iconDrawing(choice: Choice): Drawing {
  switch (choice.kind) {
    case 'weapon':
      return WEAPON_ICONS[choice.id];
    case 'evolve':
      return EVOLUTION_ICONS[choice.id][choice.branch];
    case 'passive':
      return PASSIVE_ICONS[choice.id];
    case 'heal':
      return HEAL_ICON;
    case 'gold':
      return GOLD_ICON;
  }
}

/** 선 굵기(px). 크게 그려도 아이콘만큼 굵어지지는 않는다. */
function lineOf(size: number): number {
  return 1.2 + size * 0.018;
}

interface Drawn {
  canvas: WeakRef<HTMLCanvasElement>;
  choice: Choice;
  size: number;
}

export function createIcons() {
  /** 논리 1px이 실제 화면의 몇 픽셀인지 */
  let scale = 1;
  /** 창 크기가 바뀌면 다시 그릴 것들. 버려진 화면의 것은 저절로 빠진다. */
  let drawn: Drawn[] = [];

  function paint(canvas: HTMLCanvasElement, { choice, size }: Omit<Drawn, 'canvas'>): void {
    canvas.width = Math.max(1, Math.round(size * scale));
    canvas.height = canvas.width;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    if (!pen) return;
    const zoom = canvas.width / ICON_BOX;
    pen.setTransform(zoom, 0, 0, zoom, canvas.width / 2, canvas.width / 2);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    paintDrawing(pen, iconDrawing(choice), (lineOf(size) * ICON_BOX) / size);
    roughenCanvas(pen, { scale, bend: bendOf(size / 3) });
  }

  return {
    resize(next: number): void {
      scale = next;
      for (const item of drawn) {
        const canvas = item.canvas.deref();
        if (canvas) paint(canvas, item);
      }
    },
    /** size는 논리 px */
    make(choice: Choice, size: number): HTMLCanvasElement {
      const canvas = document.createElement('canvas');
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      paint(canvas, { choice, size });
      drawn = drawn.filter((item) => item.canvas.deref());
      drawn.push({ canvas: new WeakRef(canvas), choice, size });
      return canvas;
    },
  };
}
