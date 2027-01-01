/** 왼쪽 위 아이콘의 작은 설명: 올리면 뜨고, 누르면 멈춰 자세히 연다(레벨업 화면에서는 설명만). */
import type { GameState } from '../sim/types.ts';
import { h } from './dom.ts';
import type { Peek } from './loadout.ts';
import { ownedInfo } from './owned-info.ts';
import type { Info } from './owned-info.ts';
import type { ScreenName } from './view.ts';

export interface TooltipDeps {
  stage: HTMLElement;
  screen(): ScreenName | null;
  /** 누른 것을 골라 두고 일시정지를 부탁한다. */
  open(key: string): void;
}

const HINT = '누르면 멈추고 자세히 봅니다';

function lines({ name, text, now, next }: Info, hint: string): HTMLElement[] {
  const rows: [string, string][] = [
    ['name', name],
    ['text', text],
    ['now', now],
    ['next', next],
    ['hint', hint],
  ];
  return rows
    .filter(([, line]) => line !== '')
    .map(([kind, line]) => h('p', { class: kind }, line));
}

/** 아이콘 아래, 가진 것 전부의 밑에 놓아 다른 아이콘을 가리지 않는다. 좌표는 stage의 논리 px */
function place(box: HTMLElement, stage: HTMLElement, at: HTMLElement): void {
  const frame = stage.getBoundingClientRect();
  const zoom = frame.width / stage.offsetWidth || 1;
  const below = at.closest('.hud-left') ?? at;
  const top = (below.getBoundingClientRect().bottom - frame.top) / zoom + 8;
  const left = (at.getBoundingClientRect().left - frame.left) / zoom;
  box.style.top = `${top}px`;
  box.style.left = `${left}px`;
}

export function createTooltip({ stage, screen, open }: TooltipDeps) {
  const body = h('div', { class: 'tip-body' });
  const box = h('div', { class: 'tip' }, body);
  box.hidden = true;
  // 라인 보일과 글꼴이 전투 정보와 같은 박자를 따른다.
  const layer = h('div', { class: 'hud tip-layer' }, box);
  let state: Readonly<GameState> | null = null;
  let shown: { key: string; at: HTMLElement; pinned: boolean; text: string } | null = null;

  function hide(): void {
    shown = null;
    box.hidden = true;
  }

  /** 지금 판에서 글을 다시 만든다. 글이 그대로면 손대지 않고, 가진 것에서 사라졌으면 닫는다. */
  function refresh(): void {
    if (!shown || !state) return;
    const info = shown.at.isConnected && ownedInfo(state).find(({ key }) => key === shown?.key);
    if (!info) return hide();
    const hint = screen() === 'play' && !shown.pinned ? HINT : '';
    const text = [info.name, info.text, info.now, info.next, hint].join('\n');
    if (text === shown.text) return;
    shown.text = text;
    body.replaceChildren(...lines(info, hint));
  }

  function show(key: string, at: HTMLElement, pinned: boolean): void {
    const where = screen();
    if (where !== 'play' && where !== 'choice') return;
    shown = { key, at, pinned, text: '' };
    box.hidden = false;
    place(box, stage, at);
    refresh();
  }

  // 손가락으로 띄운 것은 다른 곳을 치면 닫힌다.
  window.addEventListener(
    'pointerdown',
    ({ target }) => {
      if (shown?.pinned && !(target as Element).closest?.('.owned')) hide();
    },
    { capture: true },
  );

  const peek: Peek = {
    over: (key, at) => show(key, at, false),
    out() {
      if (!shown?.pinned) hide();
    },
    press(key, at, finger) {
      if (screen() === 'play') {
        hide();
        open(key);
      } else if (finger) show(key, at, true);
    },
  };

  return {
    layer,
    peek,
    hide,
    update(current: Readonly<GameState>, calm: boolean): void {
      state = current;
      layer.classList.toggle('calm', calm);
      refresh();
    },
  };
}
