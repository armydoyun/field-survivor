/** 도감 · 쪽지의 글과, 처음 만남 쪽지의 차례 · 저장 · 설정. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Archive } from '../src/app/archive.ts';
import { NOTE_SECONDS, Notes } from '../src/app/notes.ts';
import { parseProfile } from '../src/app/profile-parse.ts';
import { BOSS_TEXT } from '../src/data/book/bosses.ts';
import { CHARACTER_TEXT } from '../src/data/book/characters.ts';
import { FOE_TEXT } from '../src/data/book/foes.ts';
import { NOTE_IDS } from '../src/data/book/notes.ts';
import { BOSSES } from '../src/data/bosses.ts';
import { CHARACTERS } from '../src/data/characters.ts';
import { ENEMIES } from '../src/data/enemies.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { createRun } from '../src/sim/index.ts';
import { noteWords } from '../src/ui/note.ts';
import { openStore } from '../src/app/storage.ts';
import { memoryStorage } from './browser.ts';

test('모든 적 · 보스 · 캐릭터에 글이 있다', () => {
  assert.deepEqual(Object.keys(FOE_TEXT).sort(), ENEMIES.map(({ id }) => id).sort());
  assert.deepEqual(Object.keys(BOSS_TEXT).sort(), BOSSES.map(({ id }) => id).sort());
  assert.deepEqual(Object.keys(CHARACTER_TEXT).sort(), CHARACTERS.map(({ id }) => id).sort());
  const texts = JSON.stringify([FOE_TEXT, BOSS_TEXT, CHARACTER_TEXT]);
  assert.doesNotMatch(texts, /""|undefined|NaN/);
  for (const id of NOTE_IDS) {
    const { title, text } = noteWords(id);
    assert.ok(title && text, id);
  }
});

function met() {
  const archive = new Archive(openStore(memoryStorage().storage));
  archive.update((profile) => (profile.guides = ['loop']));
  const state = createRun({ seed: 1, characterId: 'clerk', meta: {} });
  state.enemies = [];
  state.time = 1;
  return { archive, notes: new Notes(archive), state };
}

test('처음 보는 것은 한 번에 하나씩 줄을 서고, 본 것은 다시 나오지 않는다', () => {
  const { archive, notes, state } = met();
  spawnEnemy(state, 'dust', state.player.x + 100, state.player.y);
  spawnEnemy(state, 'bug', state.player.x - 100, state.player.y);
  spawnEnemy(state, 'clip', state.player.x + 5000, state.player.y);
  notes.watch(state);
  assert.equal(notes.hints(state).note, 'foe:dust');
  notes.watch(state);
  assert.equal(notes.hints(state).note, 'foe:dust');
  state.time += NOTE_SECONDS;
  notes.watch(state);
  assert.equal(notes.hints(state).note, 'foe:bug');
  state.time += NOTE_SECONDS;
  notes.watch(state);
  assert.equal(notes.hints(state).note, null);
  assert.deepEqual(archive.profile.notes, ['foe:dust', 'foe:bug']);
});

test('상자와 보스는 앞서고, 고리를 못 해 봤거나 꺼 두었으면 기다린다', () => {
  const { archive, notes, state } = met();
  spawnEnemy(state, 'dust', state.player.x + 100, state.player.y);
  state.boxes.push({ id: 99, x: state.player.x, y: state.player.y, left: 10 });
  archive.update((profile) => (profile.guides = []));
  notes.watch(state);
  assert.equal(notes.hints(state).note, null);
  archive.update((profile) => {
    profile.guides = ['loop'];
    profile.settings.notes = false;
  });
  notes.watch(state);
  assert.equal(notes.hints(state).note, null);
  assert.deepEqual(archive.profile.notes, []);
  archive.update((profile) => (profile.settings.notes = true));
  notes.watch(state);
  assert.equal(notes.hints(state).note, 'box');
});

test('옛 저장은 쪽지가 켜진 채 빈 것으로 읽고, 처음부터 다시 보기는 둘 다 잊는다', () => {
  const old = parseProfile(JSON.stringify({ version: 1, gold: 5, settings: { sound: true } }));
  assert.deepEqual([old.gold, old.settings.notes, old.notes], [5, true, []]);
  const saved = parseProfile(JSON.stringify({ version: 1, notes: ['box', 'foe:dust', 'x', 3] }));
  assert.deepEqual(saved.notes, ['foe:dust', 'box']);
  const { archive, notes, state } = met();
  state.boxes.push({ id: 99, x: state.player.x, y: state.player.y, left: 10 });
  notes.watch(state);
  notes.forget();
  assert.deepEqual(
    [archive.profile.guides, archive.profile.notes, notes.hints(state).note],
    [[], [], null],
  );
});
