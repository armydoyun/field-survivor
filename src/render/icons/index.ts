/** 카드와 HUD에 쓰는 아이콘의 입구. 화면 배율에 맞는 해상도로 그린다. 한 번 구운 것은 옮겨 찍는다. */
import type { Choice } from '../../sim/types.ts';
import { EVOLUTION_ICONS } from './evolutions.ts';
import { LASSO_ICON, LOOP_FORM_ICONS } from './lasso.ts';
import { ICON_BOX, paintDrawing } from './layers.ts';
import type { Drawing } from './layers.ts';
import { bendOf, roughenCanvas } from '../pen-sprite.ts';
import { createRedraws } from '../redraws.ts';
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
    case 'lasso':
      return choice.form ? LOOP_FORM_ICONS[choice.form] : LASSO_ICON;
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

interface Icon {
  choice: Choice;
  /** 논리 px */
  size: number;
}

/** 라인 보일의 장 수와 윤곽이 흔들리는 폭(px) */
const FRAMES = 3;
const BOIL = 0.7;

/** 한 장: 네모 캔버스에 아이콘을 그리고 펜의 결과 그 장의 흔들림을 입힌다. */
function paintFrame(
  canvas: HTMLCanvasElement,
  { choice, size }: Icon,
  scale: number,
  frame: number,
) {
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return;
  const zoom = canvas.width / ICON_BOX;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, canvas.width, canvas.height);
  pen.setTransform(zoom, 0, 0, zoom, canvas.width / 2, canvas.width / 2);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  paintDrawing(pen, iconDrawing(choice), (lineOf(size) * ICON_BOX) / size);
  const boil = { frame, reach: size * 0.4, amp: BOIL };
  roughenCanvas(pen, { scale, bend: bendOf(size / 3), boil });
}

/** 석 장을 처음부터 옆으로 붙여 긋는다. 펜의 결을 입히느라 비싸다. */
function bake(canvas: HTMLCanvasElement, icon: Icon, scale: number): void {
  const side = Math.max(1, Math.round(icon.size * scale));
  canvas.width = side * FRAMES;
  canvas.height = side;
  const sheet = canvas.getContext('2d');
  const one = document.createElement('canvas');
  one.width = side;
  one.height = side;
  if (!sheet) return;
  for (let frame = 0; frame < FRAMES; frame += 1) {
    paintFrame(one, icon, scale, frame);
    sheet.drawImage(one, frame * side, 0);
  }
}

export function createIcons() {
  /** 구운 아이콘: 그림표의 항목 + 논리 · 픽셀 크기(선 굵기가 논리 크기를 따른다). */
  const baked = new Map<Drawing, Map<string, HTMLCanvasElement>>();
  /** 캔버스 하나에 석 장이 옆으로 있다. 어느 장이 보일지는 ui/boil.css가 자리(object-position)로 고른다. */
  const paint = (canvas: HTMLCanvasElement, icon: Icon, scale: number) => {
    const drawing = iconDrawing(icon.choice);
    const sizes = baked.get(drawing) ?? new Map<string, HTMLCanvasElement>();
    baked.set(drawing, sizes);
    const key = `${icon.size},${Math.max(1, Math.round(icon.size * scale))}`;
    let sheet = sizes.get(key);
    if (!sheet) {
      sheet = document.createElement('canvas');
      bake(sheet, icon, scale);
      sizes.set(key, sheet);
    }
    canvas.width = sheet.width;
    canvas.height = sheet.height;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  };
  const redraws = createRedraws<Icon>(paint);
  const { draw } = redraws;
  return {
    /** 배율이 바뀌면 구운 것을 버리고 새 크기로 굽는다. */
    resize(scale: number): void {
      baked.clear();
      redraws.resize(scale);
    },
    /** size는 논리 px */
    make(choice: Choice, size: number): HTMLCanvasElement {
      const canvas = document.createElement('canvas');
      canvas.className = 'icon';
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      draw(canvas, { choice, size });
      return canvas;
    },
  };
}
