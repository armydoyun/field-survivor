/** 모든 모습을 한 장에 늘어놓는 장면들 */
import { DEFAULT_SETTINGS } from '../../src/data/settings.ts';
import type { Settings } from '../../src/data/settings.ts';
import { createRenderer } from '../../src/render/index.ts';
import type { Branch, GameEvent, GameState, WeaponId } from '../../src/sim/types.ts';
import {
  elite,
  emptyState,
  fire,
  foe,
  hazard,
  loopEvents,
  pickup,
  shot,
  spread,
  weapon,
  zone,
} from './state.ts';

type Note = [string, number, number];

/** 장면 하나를 그려 새 캔버스로 돌려준다. */
export function render(
  state: GameState,
  events: GameEvent[] = [],
  time = 0.05,
  settings: Settings = { ...DEFAULT_SETTINGS, allNumbers: true },
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const renderer = createRenderer(canvas);
  renderer.resize(1);
  renderer.consume(events, state, settings);
  for (let left = time; left > 0; left -= 1 / 60) renderer.advance(Math.min(left, 1 / 60));
  renderer.draw(state, 1, settings);
  return canvas;
}

function write(pen: CanvasRenderingContext2D, notes: Note[], left: number, top: number): void {
  pen.font = '13px sans-serif';
  pen.textAlign = 'center';
  pen.fillStyle = '#23303f';
  for (const [text, x, y] of notes) pen.fillText(text, x + left, y + top);
}

export function annotate(canvas: HTMLCanvasElement, notes: Note[]): HTMLCanvasElement {
  const pen = canvas.getContext('2d')!;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  write(pen, notes, 640, 360);
  return canvas;
}

export function foeSheet(): HTMLCanvasElement {
  const state = emptyState();
  const notes: Note[] = [];
  const ids = ['dust', 'bug', 'blot', 'clip', 'pin', 'smudge', 'mystery'];
  ids.forEach((id, index) => {
    const x = -480 + index * 160;
    state.enemies.push(foe(id, x, -270, { angle: 0 }), foe(id, x - 30, -215));
    notes.push([id, x, -310]);
    state.enemies.push(elite(id, x, -120));
  });
  notes.push(['정예', -590, -120]);
  const flashed = foe('blot', -440, 90);
  const marked = [foe('dust', -330, 90, { marked: 1 }), foe('smudge', -270, 90, { marked: 1 })];
  const stunned = [foe('clip', -160, 90, { stun: 1 }), foe('bug', -115, 90, { stun: 1 })];
  const warning = { angle: -0.15, length: 300, width: 34, progress: 0.6 };
  state.enemies.push(flashed, ...marked, ...stunned, foe('clip', 120, 90, { warning, angle: 0 }));
  notes.push(
    ['번쩍', -440, 130],
    ['표시', -300, 130],
    ['멈칫', -140, 130],
    ['돌진 예고', 200, 130],
  );
  for (let index = 0; index < 8; index += 1) {
    state.pickups.push(pickup('xp', -560 + index * 18, 230));
  }
  state.pickups.push(pickup('star', -360, 230), pickup('chest', -270, 230));
  notes.push(['경험치', -500, 265], ['별', -360, 265], ['도장 상자', -270, 275]);
  state.player.invulnerable = 0;
  const hit: GameEvent = {
    type: 'hit',
    target: flashed.id,
    source: 'pencil',
    x: flashed.x,
    y: flashed.y,
    amount: 14,
  };
  return annotate(render(state, [hit], 0.04), notes);
}

export function bossSheet(): HTMLCanvasElement {
  const state = emptyState();
  const circle = (radius: number) => ({ type: 'circle' as const, radius });
  state.enemies.push(
    foe('crumple', -470, -200),
    foe('spill', -230, -200),
    foe('shredder', 40, -200),
    foe('shredder', 420, -150, { pose: 'suck' }),
    foe('smudge', 1400, -600, { rank: 'boss' }),
    foe('crumple', -1500, 300),
  );
  ['pin', 'crumple', 'spill', 'shredder', 'mystery'].forEach((owner, index) => {
    for (let copy = 0; copy < 3; copy += 1) {
      const x = -560 + index * 90 + copy * 18;
      state.hazards.push(hazard(owner, x, 20 + copy * 18, circle(7), { isBullet: true }));
    }
  });
  state.hazards.push(
    hazard('spill', -500, 190, circle(70), { warn: 0.5 }),
    hazard('spill', -330, 190, circle(70)),
    hazard('mystery', -170, 190, circle(55)),
    hazard('shredder', 80, 150, { type: 'band', angle: 0, length: 480, width: 60 }, { warn: 0.4 }),
    hazard('shredder', 80, 250, { type: 'band', angle: 0, length: 480, width: 60 }),
  );
  return annotate(render(state), [
    ['구겨진 뭉치', -470, -120],
    ['쏟아진 잉크', -230, -110],
    ['파쇄기', 40, -90],
    ['파쇄기 · 빨아들이는 중', 420, -20],
    ['적 탄: pin · crumple · spill · shredder · 모름', -370, -15],
    ['예고', -500, 280],
    ['웅덩이', -330, 280],
    ['기본', -170, 265],
    ['칼날 띠 예고', 320, 110],
    ['칼날 띠', 320, 300],
  ]);
}

type Setup = (state: GameState, events: GameEvent[], evolution: Branch | null) => void;

const circle = (radius: number) => ({ type: 'circle' as const, radius });

function around(state: GameState, id: WeaponId, radius: number, reach: number): void {
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2 + 0.2;
    state.shots.push(
      shot(id, Math.cos(angle) * reach, Math.sin(angle) * reach, angle, radius),
      shot(id, Math.cos(angle) * reach * 1.9, Math.sin(angle) * reach * 1.2, angle, radius),
    );
  }
}

const SETUPS: Record<WeaponId, Setup> = {
  pencil: (state) => around(state, 'pencil', 4, 75),
  ruler(_state, events, evolution) {
    if (evolution === 'A') events.push(fire(-0.3, 280, 0.45));
    else if (evolution === 'B') {
      for (const turn of [0, 1, 2]) events.push(fire((turn * Math.PI * 2) / 3, 115, 2.6));
    } else events.push(fire(0, 110, 2.6), fire(Math.PI, 110, 2.6));
  },
  compass(state, _events, evolution) {
    const rings = evolution === 'B' ? [70, 120] : [evolution === 'A' ? 150 : 90];
    for (const reach of rings) {
      for (let index = 0; index < 4; index += 1) {
        const angle = (index / 4) * Math.PI * 2 + reach * 0.02;
        const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        const radius = evolution === 'A' ? 14 : 10;
        state.zones.push(zone('compass', 'needle', x, y, circle(radius)));
      }
    }
  },
  tack(state, _events, evolution) {
    for (const [x, y] of [
      [-170, 40],
      [-90, -60],
      [-40, 80],
    ]) {
      state.zones.push(zone('tack', 'tack', x, y, circle(40)));
    }
    state.zones.push(zone('tack', 'blast', 130, -20, circle(55), 0.14, 0.25));
    if (evolution === 'A') around(state, 'tack', 4, 45);
  },
  band(state, _events, evolution) {
    around(state, 'band', evolution === 'A' ? 16 : 6, 85);
  },
  stapler: (state) => around(state, 'stapler', 4, 70),
  marker(state, _events, evolution) {
    const width = evolution === 'A' ? 52 : 36;
    for (const [x, y, angle] of [
      [20, -70, 0.2],
      [-230, 70, -0.5],
    ]) {
      const shape = { type: 'band' as const, angle, length: 220, width };
      state.zones.push(zone('marker', 'stripe', x, y, shape));
    }
    state.trail.points = [
      { x: -240, y: -90 },
      { x: -140, y: -100 },
      { x: -100, y: -30 },
      { x: 0, y: 0 },
    ];
    state.trail.length = 300;
    if (evolution === 'B') state.enemies.forEach((enemy) => (enemy.marked = 1));
  },
  plane(state, _events, evolution) {
    around(state, 'plane', evolution === 'B' ? 9 : 6, 80);
    const radius = evolution === 'B' ? 150 : 60;
    state.zones.push(zone('plane', 'blast', 180, 40, circle(radius), 0.16, 0.25));
  },
  eraser(state, _events, evolution) {
    const sand = evolution === 'B';
    const at: [number, number][] = sand
      ? [[90, -20]]
      : [
          [-110, -20],
          [90, 50],
        ];
    for (const [x, y] of at) {
      const rub = zone('eraser', 'eraser', x, y, circle(46), 0.4, 0.6);
      Object.assign(rub.memory, { rubbing: 1, sand: sand ? 1 : 0 });
      state.zones.push(rub);
      state.hazards.push(hazard('pin', x + 55, y - 40, circle(7), { isBullet: true }));
    }
    if (evolution === 'A') {
      state.zones.push(zone('eraser', 'crumbs', -60, 60, circle(46), 2, 3));
      state.zones.push(zone('eraser', 'crumbs', 10, -80, circle(46), 2, 3));
    }
    const flying = zone('eraser', 'eraser', 30, -100, circle(46), 0.8, 1);
    Object.assign(flying.memory, { rubbing: 0, tx: 120, ty: -130 });
    if (!sand) state.zones.push(flying);
  },
  tape(state, _events, evolution) {
    const box = evolution === 'B';
    const size = { length: box ? 230 : 170, width: box ? 44 : 26 };
    for (const [x, y, angle] of [
      [-150, -90, 1.3],
      [40, -95, 0.15],
    ]) {
      const shape = { type: 'band' as const, angle, ...size };
      state.zones.push(zone('tape', 'tape', x, y, shape, 1.6, 2.5));
    }
    state.enemies.push(foe('dust', 110, -90, { stun: 1 }), foe('bug', -125, -20, { stun: 1 }));
  },
};

/** 무기 한 가지(기본 · A · B)를 가운데만 잘라 낸다. */
function weaponTile(id: WeaponId, evolution: Branch | null): HTMLCanvasElement {
  const state = emptyState();
  const events: GameEvent[] = [];
  weapon(state, id, evolution);
  for (let index = 0; index < 9; index += 1) {
    const at = spread(index + 3, 60, 220);
    state.enemies.push(foe(['dust', 'bug', 'blot'][index % 3], at.x, at.y));
  }
  SETUPS[id](state, events, evolution);
  return render(state, events, 0.08);
}

export function weaponSheet(ids: WeaponId[]): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = 1260;
  sheet.height = ids.length * 262;
  const pen = sheet.getContext('2d')!;
  ids.forEach((id, row) => {
    [null, 'A', 'B'].forEach((evolution, column) => {
      const tile = weaponTile(id, evolution as Branch | null);
      pen.drawImage(tile, 320, 160, 640, 400, column * 420, row * 262, 420, 262);
      pen.strokeStyle = '#23303f';
      pen.strokeRect(column * 420, row * 262, 420, 262);
      write(pen, [[`${id} ${evolution ?? '기본'}`, 60, 20]], column * 420, row * 262);
    });
  });
  return sheet;
}

export function loopSheet(): HTMLCanvasElement {
  const sheet = document.createElement('canvas');
  sheet.width = 1280;
  sheet.height = 1080;
  const pen = sheet.getContext('2d')!;
  const frames = [0.03, 0.2, 0.36, 0.72, 1.8, 0.2];
  frames.forEach((time, index) => {
    const state = emptyState();
    const caught = Array.from({ length: 14 }, (_, order) => {
      const at = spread(order + 1, 25, 120);
      return foe(['dust', 'bug', 'clip', 'blot'][order % 4], at.x, at.y * 0.8);
    });
    for (let order = 0; order < 25; order += 1) {
      const at = spread(order + 40, 210, 400);
      state.enemies.push(foe('dust', at.x, at.y));
    }
    const calm = index === 5;
    const settings = { ...DEFAULT_SETTINGS, reducedEffects: calm };
    state.trail.cooldown = 1.4;
    const tile = render(state, loopEvents(caught, 160), time, settings);
    const [left, top] = [(index % 2) * 640, Math.floor(index / 2) * 360];
    pen.drawImage(tile, left, top, 640, 360);
    pen.strokeStyle = '#23303f';
    pen.strokeRect(left, top, 640, 360);
    write(pen, [[`${time}s${calm ? ' · 이펙트 줄이기' : ''}`, 80, 20]], left, top);
  });
  return sheet;
}
