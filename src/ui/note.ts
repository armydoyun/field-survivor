/** 쪽지 한 장: 처음 만난 적 · 보스, 감싸기, 낙서 상자, 완성형, 덧칠. 무엇을 띄울지는 app/notes.ts */
import { BOSS_TEXT } from '../data/book/bosses.ts';
import { FOE_TEXT } from '../data/book/foes.ts';
import { NOTE_TEXT } from '../data/book/notes.ts';
import { BOSSES, bossData } from '../data/bosses.ts';
import { enemyData } from '../data/enemies.ts';
import type { BossId, EnemyId, FoeId, NoteId, WrapId } from '../data/schema.ts';
import { h } from './dom.ts';
import type { Art } from './view.ts';

const PICTURE = 72;

interface Words {
  title: string;
  text: string;
  foe?: FoeId;
}

const isBoss = (id: string): id is BossId => id in BOSS_TEXT;

function wrapWords(wrap: WrapId): Words {
  const { id } = BOSSES.find((boss) => BOSS_TEXT[boss.id].wrap.id === wrap) ?? BOSSES[0];
  const { name, how } = BOSS_TEXT[id].wrap;
  return { title: `감싸기: ${name}`, text: how, foe: id };
}

export function noteWords(note: NoteId): Words {
  if (note === 'box' || note === 'evolve' || note === 'coat') return NOTE_TEXT[note];
  if (note.startsWith('wrap:')) return wrapWords(note.slice('wrap:'.length) as WrapId);
  const id = note.slice('foe:'.length);
  if (isBoss(id)) {
    return { title: `보스: ${bossData(id).name}`, text: BOSS_TEXT[id].meet, foe: id };
  }
  const foe = id as EnemyId;
  return { title: `처음 보는 적: ${enemyData(foe).name}`, text: FOE_TEXT[foe].meet, foe };
}

export function noteCard(note: NoteId, picture: Art['foe']): HTMLElement {
  const { title, text, foe } = noteWords(note);
  return h(
    'div',
    { class: 'note' },
    ...(foe ? [picture(foe, PICTURE)] : []),
    h('div', { class: 'note-words' }, h('b', {}, title), h('p', {}, text)),
  );
}

/** 전투 화면의 쪽지 자리. 바뀔 때마다 새 장을 만든다(펜 그림은 부른 쪽이 입힌다). */
export function createNoteSlot(picture: Art['foe']) {
  const root = h('div', { class: 'note-slot' });
  let shown: NoteId | null = null;
  return {
    root,
    /** 새 장을 놓았으면 true */
    update(note: NoteId | null): boolean {
      if (note === shown) return false;
      shown = note;
      root.replaceChildren(...(note ? [noteCard(note, picture)] : []));
      return note !== null;
    },
  };
}
