/** 손글씨 글꼴 석 벌을 품은 CSS와 라이선스 고지. 빌드와 그림 점검이 함께 쓴다. */
import { readFile } from 'node:fs/promises';

const FOLDER = 'assets/fonts';
const FRAMES = [0, 1, 2];

/** lettering.css의 글꼴 주소를 글꼴 자체로 바꾸고 맨 앞에 고지를 붙인다. */
export async function letteringCss() {
  const [css, license, ...fonts] = await Promise.all([
    readFile('src/ui/lettering.css', 'utf8'),
    readFile(`${FOLDER}/OFL.txt`, 'utf8'),
    ...FRAMES.map((frame) => readFile(`${FOLDER}/yeobaek-pen-${frame}.woff2`, 'base64')),
  ]);
  const inline = fonts.reduce((text, font, frame) => {
    const address = `url('../../assets/fonts/yeobaek-pen-${frame}.woff2')`;
    if (!text.includes(address)) throw new Error(`lettering.css에 글꼴 주소가 없다: ${address}`);
    return text.replace(address, () => `url(data:font/woff2;base64,${font})`);
  }, css);
  const notice = 'Yeobaek Pen: Gaegu의 글자 일부를 잘라 윤곽을 고친 글꼴';
  return `/*! ${notice}\n${license.trim()}\n*/\n${inline}`;
}
