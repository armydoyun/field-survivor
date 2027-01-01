/** 한 줄에 모두 보이는 선택지. 고른 것에 손으로 그은 동그라미를 친다. 설정과 지면 · 캐릭터 고르기가 쓴다. */
import { h } from './dom.ts';

export interface Option {
  /** 글, 또는 색 점 같은 그림 */
  face: string | HTMLElement;
  /** 화면을 읽어 주는 도구와 말풍선에 쓰는 이름 */
  name: string;
  /** 아직 고를 수 없다. */
  locked?: boolean;
}

/** 동그라미의 크기(px): 글자 하나 · 빈칸의 폭과 둘레의 여유 */
const LETTER = 16;
const SPACE = 5;
const MARGIN = 25;
const HEIGHT = 30;

/** 손가락 기기에서는 글과 함께 커진다(touch.css의 --option). */
const scaled = (size: number) => `calc(${size}px * var(--option, 1))`;

/** 동그라미의 자리. 그림은 penned.ts가 입힌다. */
function ring(face: Option['face']): HTMLElement {
  const letters = typeof face === 'string' ? [...face] : ['점'];
  const text = letters.reduce((sum, letter) => sum + (letter === ' ' ? SPACE : LETTER), 0);
  const root = h('span', { class: 'ring' });
  root.style.width = scaled(Math.max(HEIGHT + 2, text + MARGIN));
  root.style.height = scaled(HEIGHT);
  return root;
}

/** 마우스로 바로 고르는 자리. 그 줄의 클릭(다음 것 · 판 시작)으로 번지지 않는다. */
export function onPick(element: HTMLElement, pick: () => void): HTMLElement {
  element.addEventListener('click', (event) => {
    event.stopPropagation();
    pick();
  });
  return element;
}

/** 버튼 안에서는 자식의 상태가 읽히지 않으므로, 묶음 전체가 고른 것의 이름을 말하게 한다. */
export function spoken(element: HTMLElement, text: string): HTMLElement {
  element.setAttribute('role', 'img');
  element.setAttribute('aria-label', text);
  return element;
}

export function optionRow(
  options: readonly Option[],
  chosen: number,
  pick: (index: number) => void,
): HTMLElement {
  const items = options.map(({ face, name, locked = false }, index) => {
    const item = h('span', { class: locked ? 'option locked' : 'option' }, face);
    item.title = name;
    if (locked) item.setAttribute('aria-disabled', 'true');
    if (index === chosen) {
      item.setAttribute('aria-current', 'true');
      item.append(ring(face));
    }
    // 잠긴 것을 눌러도 알린다. app이 값을 그대로 두고 막힌 소리를 낸다.
    return onPick(item, () => pick(index));
  });
  return spoken(h('span', { class: 'options' }, ...items), options[chosen]?.name ?? '');
}
