/** 우클릭(길게 누르기 · 메뉴 키) 메뉴를 띄우지 않는다. 게임에는 그것으로 하는 일이 없고, 뜨면 조작이 끊긴다. */

export function blockContextMenu(page: EventTarget): void {
  page.addEventListener('contextmenu', (event) => event.preventDefault());
}
