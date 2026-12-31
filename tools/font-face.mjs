/** 손글씨 글꼴을 품은 CSS와 라이선스 고지. 빌드와 그림 점검이 함께 쓴다. */
import { readFile } from 'node:fs/promises';

const FOLDER = 'assets/fonts';

/** lettering.css의 글꼴 주소를 글꼴 자체로 바꾸고 맨 앞에 고지를 붙인다. */
export async function letteringCss() {
  const [css, license, font] = await Promise.all([
    readFile('src/ui/lettering.css', 'utf8'),
    readFile(`${FOLDER}/OFL.txt`, 'utf8'),
    readFile(`${FOLDER}/gaegu.woff2`, 'base64'),
  ]);
  const address = "url('../../assets/fonts/gaegu.woff2')";
  if (!css.includes(address)) throw new Error('lettering.css에 글꼴 주소가 없다.');
  const inline = css.replace(address, () => `url(data:font/woff2;base64,${font})`);
  return `/*! Gaegu (글자 일부만 담음)\n${license.trim()}\n*/\n${inline}`;
}
