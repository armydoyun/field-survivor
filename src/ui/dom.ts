/** DOM 요소 · 버튼 · 시각 표기 도구. */

type Child = Node | string;

interface Options {
  class?: string;
  onClick?: () => void;
}

/** 요소 하나를 만든다. 글은 언제나 textContent로 넣는다. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: Options = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options.class) element.className = options.class;
  if (options.onClick) element.addEventListener('click', options.onClick);
  element.append(...children);
  return element;
}

/** 바뀌었을 때만 쓴다. 매 프레임 불러도 화면을 다시 계산하지 않는다. */
export function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

export function button(label: string, onClick: () => void): HTMLButtonElement {
  return h('button', { class: 'plain', onClick }, label);
}

/** 화면이 뜨면 이 버튼에 초점이 간다. Enter로 바로 누를 수 있다. */
export function primary(label: string, onClick: () => void): HTMLButtonElement {
  const element = h('button', { class: 'primary', onClick }, label);
  element.dataset.autofocus = 'true';
  return element;
}

export function clock(seconds: number): string {
  const whole = Math.floor(seconds);
  const rest = String(whole % 60).padStart(2, '0');
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${rest}`;
}
