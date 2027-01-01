/** 낙서 그림을 PNG 파일로 내려받는다. 서버에 보내지 않는다. */

const FILE_NAME = 'margin-doodle.png';
/** 내려받기가 주소를 읽을 시간 */
const KEEP_MS = 10_000;

export function saveDoodle(picture: HTMLCanvasElement): void {
  picture.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = FILE_NAME;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), KEEP_MS);
  }, 'image/png');
}
