/**
 * 손글씨 글꼴 Gaegu에서 큰 글자에 쓰는 글자만 잘라 assets/fonts/에 둔다. 제목이나 이름을 바꿨을 때만 돌린다.
 *   node tools/font.mjs
 * 빠진 글자는 tests/lettering.test.ts가 잡는다. 빌드는 받아 둔 파일만 쓴다.
 */
import { writeFile } from 'node:fs/promises';

/** 화면 이름 · 결과 · 전장의 큰 글자 · 보스와 캐릭터의 이름 */
const TEXTS = [
  '여백 선으로 감싸면 지워집니다',
  '캐릭터 선택 영구 강화 도장첩 설정 레벨 일시정지 새로 시작할까요?',
  '끝까지 버텼다 지워졌다 여기서 접었다',
  '지움 덧 펴기! 닦기! 종이 걸림! 멈춤!',
  '구겨진 뭉치 쏟아진 잉크 파쇄기 메트로놈 서기 제도사 사서',
  '0123456789 / : + - · . , ! ? %',
];
const FONT = 'assets/fonts/gaegu.woff2';
const LICENSE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/gaegu/OFL.txt';
/** 이 이름을 보고 woff2를 준다. */
const AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36';

async function get(url) {
  const answer = await fetch(url, { headers: { 'user-agent': AGENT } });
  if (!answer.ok) throw new Error(`${answer.status} ${url}`);
  return answer;
}

const letters = [...new Set(TEXTS.join(''))].sort().join('');
const query = `family=Gaegu:wght@700&text=${encodeURIComponent(letters)}`;
const css = await (await get(`https://fonts.googleapis.com/css2?${query}`)).text();
const [, address] = /url\((\S+)\) format\('woff2'\)/.exec(css) ?? [];
if (!address) throw new Error(`글꼴 주소를 찾지 못했다.\n${css}`);
const font = Buffer.from(await (await get(address)).arrayBuffer());
await writeFile(FONT, font);
await writeFile('assets/fonts/OFL.txt', await (await get(LICENSE)).text());
console.log(`${FONT} ${letters.length}자 ${(font.length / 1024).toFixed(1)}KB`);
