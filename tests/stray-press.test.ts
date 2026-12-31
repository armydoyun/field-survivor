/** 저절로 뜬 카드 · 결과 화면의 직후에 누른 것을 무시하는가. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STRAY, ignoreStrayPresses } from '../src/app/stray-press.ts';

function page() {
  const target = new EventTarget();
  const world = { now: 1000 };
  const shown = ignoreStrayPresses(target, () => world.now);
  let clicks = 0;
  target.addEventListener('click', () => void (clicks += 1));
  /** 누르고 held만큼 뒤에 뗀다. 클릭이 버튼까지 갔으면 true */
  const press = (held = 0) => {
    target.dispatchEvent(new Event('pointerdown'));
    world.now += held;
    const before = clicks;
    target.dispatchEvent(Object.assign(new Event('click'), { detail: 1 }));
    return clicks > before;
  };
  return { world, shown, press };
}

test('카드와 결과가 뜬 직후의 마우스 · 터치는 무시하고, 조금 뒤에는 받는다', () => {
  for (const name of ['choice', 'result'] as const) {
    const { world, shown, press } = page();
    shown(name);
    assert.equal(press(), false);
    world.now += STRAY - 1;
    assert.equal(press(), false);
    assert.equal(press(STRAY), false, '일찍 누르고 늦게 뗀 것');
    assert.equal(press(), true);
    shown(name);
    assert.equal(press(), false, '이어서 뜬 다음 카드');
  }
});

test('직접 연 화면은 바로 누를 수 있다', () => {
  const { shown, press } = page();
  shown('choice');
  shown('pause');
  assert.equal(press(), true);
});
