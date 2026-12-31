/** 손가락 기기를 세로로 들면 '가로로 돌려 주세요'를 띄우고 알린다. */

export function watchPortrait(notice: HTMLElement, onPortrait: () => void): void {
  const portrait = window.matchMedia('(orientation: portrait)');
  const update = () => {
    notice.hidden = !portrait.matches;
    if (portrait.matches) onPortrait();
  };
  portrait.addEventListener('change', update);
  update();
}
