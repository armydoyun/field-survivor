/** 손가락 기기: 그리는 해상도의 상한, 둘째 손가락의 탭, 키 안내. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clickSecondTaps } from '../src/app/second-tap.ts';
import { touchPixels } from '../src/app/touch-device.ts';
import { withKey } from '../src/ui/key-hints.ts';

test('휴대폰은 화면 크기의 두 배, 큰 태블릿은 1920×1080까지만 그린다', () => {
  const phone = 390 / 720;
  assert.equal(touchPixels(phone, 3), phone * 2);
  assert.equal(touchPixels(phone, 1), phone);
  assert.equal(touchPixels(1.2, 2), 1.5);
});

test('둘째 손가락의 탭은 한 번만 눌리고, 첫 손가락의 것은 브라우저에 맡긴다', () => {
  const target = new EventTarget();
  const clicked: string[] = [];
  clickSecondTaps(target, () => 0);
  const make = (name: string) => {
    const button = { click: () => void clicked.push(name) };
    return Object.assign(button, { closest: () => button });
  };
  const [pause, card] = [make('pause'), make('card')];
  const send = (type: string, on: object, pointerId: number, isPrimary: boolean) => {
    const event = Object.assign(new Event(type), { pointerType: 'touch', pointerId, isPrimary });
    Object.defineProperty(event, 'target', { value: on });
    target.dispatchEvent(event);
  };
  send('pointerdown', card, 1, true);
  send('pointerup', card, 1, true);
  assert.deepEqual(clicked, []);
  send('pointerdown', pause, 2, false);
  send('pointerup', pause, 2, false);
  send('pointerup', pause, 2, false);
  assert.deepEqual(clicked, ['pause']);
  send('pointerdown', card, 3, false);
  send('pointercancel', card, 3, false);
  send('pointerup', card, 3, false);
  assert.deepEqual(clicked, ['pause']);
});

test('손가락 기기의 버튼에는 키 이름이 붙지 않는다', () => {
  assert.equal(withKey('뒤로', 'ESC', false), '뒤로 (ESC)');
  assert.equal(withKey('뒤로', 'ESC', true), '뒤로');
});
