/** F9: 게임을 숨기고 아무것도 없는 흰 화면으로 바꾼다. */

const TITLE = '업무 정리표';

/** F9 숨김 화면. 게임을 통째로 감추고 탭 제목도 바꾼다. */
export function createDisguise(cover: HTMLElement, game: HTMLElement) {
  const realTitle = document.title;
  return {
    toggle(): boolean {
      const hiding = cover.hidden;
      cover.hidden = !hiding;
      game.hidden = hiding;
      document.title = hiding ? TITLE : realTitle;
      return hiding;
    },
  };
}
