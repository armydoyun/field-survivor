/** 판 도중의 정보: 경험치 · 시각 · 처치 · 가진 것 · 도움말. */
import type { GuideId } from '../data/schema.ts';
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { createBossBars } from './boss-bars.ts';
import { clock, h, setText } from './dom.ts';
import { createEventBanner } from './event-banner.ts';
import { createGauge } from './gauge.ts';
import { createLoadout } from './loadout.ts';
import { createNoteSlot } from './note.ts';
import { createPracticeCard } from './practice-card.ts';
import type { Peek } from './loadout.ts';
import { createToast } from './toast.ts';
import type { Art, Hints } from './view.ts';

/** 첫 판 안내. 무엇을 언제 띄울지는 app/guides.ts가 정한다. */
const GUIDES: Partial<Record<GuideId, string>> = {
  loop: '지나온 선에 다시 닿아 고리를 만드세요. 안에 갇힌 것이 지워집니다.',
  chest: '도장 상자는 직접 가서 주워야 합니다. 가진 것의 레벨이 저절로 오릅니다.',
};

/** 처음 움직일 때까지 시간이 멈춰 있는 동안 */
const READY = 'WASD · 방향키로 움직이거나 갈 곳을 누르면 시작합니다';
const READY_TOUCH = '아무 곳에나 손가락을 대고 밀면 움직입니다. 두 번 톡 치면 그 자리까지 갑니다';

export interface Hud {
  root: HTMLElement;
  notify(events: readonly GameEvent[], state: Readonly<GameState>): void;
  /** 새 요소가 생겼으면 true. 부른 쪽이 펜 그림을 입힌다. */
  update(
    state: Readonly<GameState>,
    settings: Readonly<Settings>,
    waiting: boolean,
    hints: Hints,
  ): boolean;
}

/** 손가락 기기의 일시정지 버튼. 모양은 touch.css */
function pauseButton(onPause: () => void): HTMLElement {
  const element = h('button', { class: 'plain hud-pause', onClick: onPause }, h('i'), h('i'));
  element.setAttribute('aria-label', '일시정지');
  return element;
}

/** onPause는 손가락 기기에만 있다. 키 안내 대신 일시정지 버튼을 둔다. */
export function createHud(
  art: Art,
  peek: Peek,
  onPause: (() => void) | null,
  onSkip: () => void,
): Hud {
  const xp = createGauge('xp');
  const time = h('div', { class: 'time' });
  const level = h('span', { class: 'level' });
  const kills = h('div', { class: 'kills' });
  const hintText = h('span');
  const coach = h('div', { class: 'coach' }, hintText);
  const ready = h('div', { class: 'ready' }, onPause ? READY_TOUCH : READY);
  const keys = h('div', { class: 'keys' });
  const loadout = createLoadout(art.icon, peek);
  const left = h('div', { class: 'hud-left' }, level, ...loadout.rows);
  const bosses = createBossBars();
  const toast = createToast();
  const banner = createEventBanner();
  const note = createNoteSlot(art.foe);
  const practice = createPracticeCard(onPause !== null, onSkip);
  const root = h('div', { class: 'hud' }, xp.root, time, kills, left, bosses.root);
  root.append(
    banner.root,
    ...toast.roots,
    ready,
    coach,
    note.root,
    practice.root,
    onPause ? pauseButton(onPause) : keys,
  );
  return {
    root,
    notify: toast.notify,
    update(state, settings, waiting, { guide, note: noteId }) {
      root.classList.toggle('calm', settings.reducedEffects);
      const { player, stats } = state;
      xp.set(player.xp / player.xpNeed);
      setText(time, clock(state.time));
      const { tier } = state.config;
      setText(level, tier > 0 ? `Lv ${player.level} · 덧칠 ${tier}` : `Lv ${player.level}`);
      setText(kills, `처치 ${stats.kills} · 올가미 ${stats.loops}`);
      const added = [loadout.update(state), bosses.update(state), note.update(noteId)];
      toast.update(state);
      // 띠가 떠 있으면 곧 올 것의 알림이 그 아래로 간다.
      root.classList.toggle('eventful', banner.update(state));
      root.classList.toggle('practicing', practice.update(state));
      ready.hidden = !waiting;
      const hint = guide ? (GUIDES[guide] ?? '') : '';
      setText(hintText, hint);
      coach.hidden = hint === '';
      const sound = settings.sound ? '켜짐' : '꺼짐';
      setText(keys, `ESC 일시정지 · F9 숨기기 · M 소리 ${sound}`);
      return added.includes(true);
    },
  };
}
