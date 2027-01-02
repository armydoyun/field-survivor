/** 그림 테스트의 재료: ARCHITECTURE.md 7절의 모양대로 채운 판 */
import type { Branch, GameEvent, GameState, WeaponId } from '../src/sim/types.ts';
import {
  elite,
  fire,
  foe,
  hazard,
  join,
  loopEvents,
  pickup,
  shot,
  weapon,
  zone,
} from '../tools/look/state.ts';
import { emptyRun } from './helpers.ts';

const WEAPON_IDS: WeaponId[] = [
  'pencil',
  'ruler',
  'compass',
  'tack',
  'band',
  'stapler',
  'marker',
  'plane',
];
const circle = { type: 'circle', radius: 40 } as const;
const band = { type: 'band', angle: 0.3, length: 200, width: 40 } as const;

/** 내 것만 있는 판: 모든 무기의 발사체와 범위 */
export function everyWeapon(evolution: Branch | null): GameState {
  const state = emptyRun();
  for (const id of WEAPON_IDS) {
    weapon(state, id, evolution);
    state.shots.push(shot(id, 40, 20, 1, 5));
  }
  state.zones.push(
    zone('compass', 'needle', 70, 0, circle),
    zone('tack', 'tack', -60, 30, circle),
    zone('marker', 'stripe', -100, -80, band),
    zone('plane', 'blast', 90, 90, circle, 0.1, 0.25),
    zone('marker', 'unknown-kind', 10, 90, band),
  );
  state.trail.points = [
    { x: -90, y: -40 },
    { x: -40, y: -60 },
    { x: 0, y: 0 },
  ];
  state.trail.length = 130;
  return state;
}

/** 모든 적 · 보스 · 위험 · 아이템과 모르는 이름 */
export function bossSheetState(): GameState {
  const state = everyWeapon('A');
  const ids = [
    'dust',
    'bug',
    'blot',
    'clip',
    'pin',
    'smudge',
    'note',
    'rest',
    'staccato',
    'mystery',
  ];
  ids.forEach((id, index) => {
    state.enemies.push(foe(id, index * 60 - 200, -150, { stun: 1, marked: 1 }), elite(id, 0, 150));
  });
  state.enemies.push(...join(foe('pair', -80, 60), foe('pair', 0, 0)), foe('pair', 90, 60));
  state.enemies.push(foe('staccato', 120, 60, { landing: { x: 160, y: 60 } }));
  for (const id of ['crumple', 'spill', 'shredder', 'metronome', 'redpen']) {
    state.enemies.push(foe(id, 200, 100), foe(id, 3000, 0, { pose: 'suck' }));
  }
  state.enemies[0].warning = { angle: 0, length: 200, width: 30, progress: 0.5 };
  for (const owner of ['pin', 'crumple', 'spill', 'shredder', 'mystery']) {
    state.hazards.push(
      hazard(owner, 50, 50, circle, { isBullet: true }),
      hazard(owner, -50, 50, circle),
      hazard(owner, -50, -50, band, { warn: 0.1 }),
      hazard(owner, 50, -50, band),
    );
  }
  const fan = { type: 'fan', angle: 1, half: 0.6, radius: 200 } as const;
  state.hazards.push(hazard('metronome', 0, 0, fan, { warn: 0.5 }));
  state.hazards.push(hazard('metronome', 0, 0, fan));
  const round = { type: 'circle', radius: 230 } as const;
  for (const warn of [3, 1, 0]) {
    state.hazards.push(hazard('redpen', 0, 0, round, { attack: 'circle', warn, warnTotal: 3.4 }));
  }
  state.hazards.push(hazard('redpen', -80, 0, band, { attack: 'underline' }));
  state.pickups.push(pickup('xp', 10, 10), pickup('star', 30, 10), pickup('chest', 60, 10));
  const unknown = 'eraser' as WeaponId;
  state.shots.push(shot(unknown, 0, 40, 0, 4));
  return state;
}

/** 휘두르기 · 올가미 · 처치 · 타격이 한꺼번에 일어난 틱 */
export function eventsFor(state: GameState): GameEvent[] {
  const caught = Array.from({ length: 30 }, (_, index) => foe('dust', index * 4 - 60, 20));
  const hit = { type: 'hit', target: 1, source: 'pencil', x: 5, y: 5, amount: 9 } as const;
  const gem = { type: 'pickup', kind: 'chest', x: 0, y: 0, value: 0 } as const;
  const levelup = { type: 'levelup', level: 2 } as const;
  const weapons = state.weapons.length > 0 ? [fire(0, 120, 2.6)] : [];
  return [...weapons, ...loopEvents(caught, 120), hit, gem, levelup];
}

/** 1.1의 새 상태: 감싸기가 열린 보스와 걸린 보스, 덧그릴 고리, 끈끈한 선, 탄 하나와 웅덩이 · 칼날 */
export function wrapScene(): GameState {
  const state = everyWeapon(null);
  const open = { open: true, cooldown: 0, held: 0, heldTotal: 0 };
  const held = { open: false, cooldown: 8, held: 2, heldTotal: 3 };
  state.enemies.push(foe('crumple', -150, 0, { wrap: open }));
  state.enemies.push(foe('shredder', 150, 0, { wrap: held }));
  state.echoes = [{ points: state.trail.points, timer: 0.3 }];
  state.mods = { ...state.mods, inkSlow: -0.2 };
  return state;
}
