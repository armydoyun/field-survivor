/** 1.1의 연출 장면: 감싸기 · 덧그리기 · 적의 공격 · 선 색. */
import { LOOP } from '../../src/data/rules.ts';
import { INKS } from '../../src/data/inks.ts';
import { DEFAULT_SETTINGS } from '../../src/data/settings.ts';
import type { BossId, FoeAttack, FoeId, WrapId } from '../../src/data/schema.ts';
import type { GameEvent, GameState, Point } from '../../src/sim/types.ts';
import { render } from './sheets.ts';
import { emptyState, foe, hazard, loopEvents, spread } from './state.ts';

const circle = (radius: number) => ({ type: 'circle' as const, radius });

/** 네모에 가까운 고리 */
export function ringPoints(x: number, y: number, radius: number): Point[] {
  return Array.from({ length: 36 }, (_, index) => {
    const angle = (index / 36) * Math.PI * 2;
    const reach = radius * (1 + Math.sin(index * 5) * 0.05);
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach * 0.8 };
  });
}

const WRAPPED: Record<WrapId, BossId> = {
  unfold: 'crumple',
  wipe: 'spill',
  jam: 'shredder',
  halt: 'metronome',
  cap: 'redpen',
};

export function wrapEvent(wrap: WrapId, x: number, y: number, radius: number): GameEvent {
  const boss = WRAPPED[wrap];
  return { type: 'wrap', wrap, boss, target: 1, held: 3, x, y, radius, angle: 0 };
}

export function attackEvent(
  attack: FoeAttack,
  phase: 'warn' | 'act',
  x: number,
  y: number,
  target = 1,
): GameEvent {
  const foeId: FoeId = attack === 'suck' || attack === 'blade' ? 'shredder' : 'spill';
  return {
    type: 'attack',
    phase,
    attack,
    foe: foeId,
    target,
    x,
    y,
    angle: 0,
    duration: 1,
  };
}

/** 감싸기 표시(열림 · 걸림)와 감싸기가 통한 순간, 덧그릴 고리, 지워진 탄 */
function markState(): { state: GameState; events: GameEvent[] } {
  const state = emptyState();
  const open = { open: true, cooldown: 0, held: 0, heldTotal: 0 };
  const held = { open: false, cooldown: 8, held: 2, heldTotal: 3 };
  state.enemies.push(
    foe('crumple', -460, -200, { wrap: open }),
    foe('shredder', -200, -200, { wrap: open, pose: 'suck' }),
    foe('crumple', 130, -200, { wrap: held }),
    foe('shredder', 420, -200, { wrap: { ...held, held: 1.2, heldTotal: 4 } }),
  );
  state.echoes = [{ points: ringPoints(-430, 140, 110), timer: LOOP.echoDelay * 0.4 }];
  state.mods = { ...state.mods, inkSlow: -0.35 };
  state.trail.points = [
    { x: -120, y: 250 },
    { x: -40, y: 180 },
    { x: 0, y: 60 },
    { x: 0, y: 0 },
  ];
  state.trail.length = 300;
  const events: GameEvent[] = [
    wrapEvent('unfold', -60, 130, 46),
    wrapEvent('wipe', 160, 150, 62),
    wrapEvent('jam', 420, 140, 64),
    { type: 'erase', owner: 'crumple', x: 250, y: -20, radius: 7, angle: 0 },
    { type: 'erase', owner: 'pin', x: 290, y: 0, radius: 7, angle: 0 },
  ];
  return { state, events };
}

export function markSheet(): HTMLCanvasElement {
  const { state, events } = markState();
  return render(state, events, 0.1);
}

export function attackSheet(): HTMLCanvasElement {
  const state = emptyState();
  const blade = hazard('shredder', -100, 220, circle(1), {
    shape: { type: 'band', angle: 0, length: 700, width: 54 },
    warn: 0,
  });
  state.hazards.push(hazard('spill', -450, -200, circle(62), { warn: 0.8 }), blade);
  state.enemies.push(foe('spill', 0, -200), foe('crumple', 250, -200), foe('pin', 480, -200));
  const events: GameEvent[] = [
    attackEvent('puddle', 'warn', -450, -200),
    attackEvent('puddle', 'act', -250, -200),
    attackEvent('summon', 'act', 0, -200),
    attackEvent('dash', 'warn', 250, -200),
    attackEvent('shot', 'act', 500, -200),
    attackEvent('dash', 'act', -450, 0),
    attackEvent('scatter', 'act', -200, 0),
    attackEvent('suck', 'warn', 100, 0),
    attackEvent('suck', 'act', 450, 0),
    { ...attackEvent('blade', 'act', -100, 220, blade.id) },
  ];
  return render(state, events, 0.12);
}

/** 덧그린 고리: 몇 순간 */
export function echoSheet(): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = 1280;
  sheet.height = 720;
  const pen = sheet.getContext('2d')!;
  [0.03, 0.2, 0.36, 0.6].forEach((time, index) => {
    const state = emptyState();
    state.trail.cooldown = 1;
    const caught = Array.from({ length: 9 }, (_, order) => {
      const at = spread(order + 1, 25, 120);
      return foe(['dust', 'bug', 'blot'][order % 3], at.x, at.y * 0.8);
    });
    const base = loopEvents(caught, 160);
    const events = base.map((event): GameEvent => {
      if (event.type === 'kill') return { ...event, source: 'echo' };
      if (event.type !== 'loop') return event;
      return { type: 'echo', points: event.points, kills: event.kills, hits: 0 };
    });
    const tile = render(state, events, time);
    pen.drawImage(tile, (index % 2) * 640, Math.floor(index / 2) * 360, 640, 360);
  });
  return sheet;
}

/** 선 색 넷: 선 · 예고 · 올가미 연출 */
export function inkSheet(): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = 1280;
  sheet.height = 720;
  const pen = sheet.getContext('2d')!;
  INKS.forEach((ink, index) => {
    const state = emptyState();
    state.trail.points = ringPoints(-60, 0, 120).slice(3);
    state.trail.length = 500;
    const settings = { ...DEFAULT_SETTINGS, ink: ink.id };
    const caught = [foe('dust', 220, -60), foe('bug', 240, 30)];
    const events = loopEvents(caught, 60).map((event) =>
      event.type === 'loop' ? { ...event, points: ringPoints(230, -10, 75) } : event,
    );
    const tile = render(state, events, 0.08, settings);
    const [left, top] = [(index % 2) * 640, Math.floor(index / 2) * 360];
    pen.drawImage(tile, 320, 180, 640, 360, left, top, 640, 360);
    pen.strokeStyle = '#23303f';
    pen.strokeRect(left, top, 640, 360);
    pen.fillStyle = '#23303f';
    pen.font = '18px sans-serif';
    pen.fillText(ink.name, left + 16, top + 28);
  });
  return sheet;
}
