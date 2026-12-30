import { LEVELING } from '../data/rules.ts';
import { passiveData } from '../data/passives.ts';
import type { Settings } from '../data/settings.ts';
import { weaponData } from '../data/weapons.ts';
import type { GameState } from '../sim/types.ts';
import { clock, h, setText } from './dom.ts';

/** 처음 올가미에 성공할 때까지만 보이는 도움말 */
const COACH = '지나온 파란 선에 다시 닿아 고리를 만드세요. 안에 갇힌 것이 지워집니다.';

/** 처음 움직일 때까지 시간이 멈춰 있는 동안 */
const READY = 'WASD · 방향키로 움직이면 시작합니다';

export interface Hud {
  root: HTMLElement;
  update(state: Readonly<GameState>, settings: Readonly<Settings>, waiting: boolean): void;
}

function createSlots(count: number): { root: HTMLElement; fill(items: string[][]): void } {
  const slots = Array.from({ length: count }, () => {
    const name = h('span');
    const level = h('b');
    return { root: h('div', { class: 'slot empty' }, name, level), name, level };
  });
  return {
    root: h('div', { class: 'slots' }, ...slots.map((slot) => slot.root)),
    fill(items) {
      slots.forEach((slot, index) => {
        const [name = '', level = ''] = items[index] ?? [];
        slot.root.classList.toggle('empty', name === '');
        setText(slot.name, name);
        setText(slot.level, level);
      });
    },
  };
}

export function createHud(): Hud {
  const xp = h('div', { class: 'xp-fill' });
  const time = h('div', { class: 'time' });
  const level = h('span', { class: 'level' });
  const kills = h('div', { class: 'kills' });
  const coach = h('div', { class: 'coach' }, COACH);
  const ready = h('div', { class: 'ready' }, READY);
  const keys = h('div', { class: 'keys' });
  const weapons = createSlots(LEVELING.weaponSlots);
  const passives = createSlots(LEVELING.passiveSlots);
  const left = h('div', { class: 'hud-left' }, level, weapons.root, passives.root);
  const bar = h('div', { class: 'xp' }, xp);
  return {
    root: h('div', { class: 'hud' }, bar, time, kills, left, ready, coach, keys),
    update(state, settings, waiting) {
      const { player, stats } = state;
      xp.style.width = `${Math.min(100, (100 * player.xp) / player.xpNeed).toFixed(1)}%`;
      setText(time, clock(state.time));
      setText(level, `Lv ${player.level}`);
      setText(kills, `처치 ${stats.kills} · 올가미 ${stats.loops}`);
      weapons.fill(state.weapons.map((slot) => [weaponData(slot.id).name, `${slot.level}`]));
      passives.fill(state.passives.map((slot) => [passiveData(slot.id).name, `${slot.level}`]));
      ready.hidden = !waiting;
      coach.hidden = stats.loops > 0;
      const sound = settings.sound ? '켜짐' : '꺼짐';
      setText(keys, `ESC 일시정지 · F9 숨기기 · M 소리 ${sound}(준비 중)`);
    },
  };
}
