/** 새 판의 처음 상태. */
import { characterData } from '../data/characters.ts';
import { LEVELING, PLAYER } from '../data/rules.ts';
import { loopLength } from './loop-stats.ts';
import { computeMods } from './mods.ts';
import { spawnOpening } from './systems/spawn.ts';
import type {
  GameState,
  Modifiers,
  Player,
  RunConfig,
  RunStats,
  WeaponId,
  WeaponSlot,
} from './types.ts';

export function xpToNext(level: number): number {
  return LEVELING.firstXp + (level - 1) * LEVELING.xpStep;
}

export function newWeapon(id: WeaponId): WeaponSlot {
  return { id, level: 1, evolution: null, cooldown: 0, memory: {} };
}

function createPlayer(mods: Modifiers): Player {
  const maxHp = PLAYER.hp + mods.maxHp;
  return {
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    radius: PLAYER.radius,
    hp: maxHp,
    maxHp,
    facing: { x: 1, y: 0 },
    moving: false,
    invulnerable: 0,
    haste: 0,
    level: 1,
    xp: 0,
    xpNeed: xpToNext(1),
    rerolls: PLAYER.rerolls + mods.rerolls,
  };
}

function createStats(): RunStats {
  return {
    kills: 0,
    loops: 0,
    loopBest: 0,
    loopKills: 0,
    rubbed: 0,
    stuckBest: 0,
    damage: {},
    bosses: [],
    bonusGold: 0,
    wraps: {},
    unhurt: 0,
    stamps: [],
  };
}

export function createRun(config: RunConfig): GameState {
  const mods = computeMods(config, []);
  const state: GameState = {
    config: { tier: 0, stage: 'grid', stamps: [], ...config },
    time: 0,
    status: 'running',
    rng: config.seed >>> 0,
    nextId: 1,
    player: createPlayer(mods),
    trail: {
      points: [{ x: 0, y: 0 }],
      length: 0,
      maxLength: loopLength(mods, { level: 1, form: '' }),
      cooldown: 0,
      guard: 0,
    },
    echoes: [],
    pools: [],
    enemies: [],
    shots: [],
    hazards: [],
    zones: [],
    pickups: [],
    boxes: [],
    challenges: [],
    weapons: [newWeapon(characterData(config.characterId).weapon)],
    passives: [],
    lasso: { level: 1, form: '' },
    mods,
    choices: null,
    director: {
      debt: 0,
      nextEvent: 0,
      nextWarn: 0,
      plans: [],
      boxesDue: 0,
      boxed: 0,
      challengesDue: [],
    },
    stats: createStats(),
    doodle: { path: [0, 0], merged: [], loops: [], bosses: [] },
    events: [],
  };
  spawnOpening(state);
  return state;
}
