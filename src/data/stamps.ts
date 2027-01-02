/** 도장의 이름 · 조건 · 골드. */
import type { StampData, StampId } from './schema.ts';

/** 도장 하나를 처음 찍은 판이 끝날 때 받는 골드 */
export const STAMP_GOLD = 100;

const SECONDS_PER_MINUTE = 60;

function stamp(id: StampId, name: string, goal: number, text: string): StampData {
  return { id, name, goal, text };
}

const loopKills = (goal: number) => `올가미 한 번에 ${goal}마리 지우기`;

const [BIG, HUGE, LOOPS, EVOLVED, UNTOUCHED, COAT] = [10, 25, 100, 4, 180, 3];
const [RUBBED, STUCK] = [300, 10];

/** 도장 18개(UPDATE-1.md 5절 · UPDATE-5.md 5절 · UPDATE-8.md 2절 · UPDATE-11.md 6절). 도장첩에 이 순서로 보인다. */
export const STAMPS: readonly StampData[] = [
  stamp('firstLoop', '첫 고리', 1, '올가미로 처음 지우기'),
  stamp('bigLoop', '큰 고리', BIG, loopKills(BIG)),
  stamp('hugeLoop', '더 큰 고리', HUGE, loopKills(HUGE)),
  stamp('hundredLoops', '백 번 긋기', LOOPS, `한 판에 올가미 ${LOOPS}번`),
  stamp('evolved', '완성', 1, '완성형 처음 고르기'),
  stamp('fourEvolved', '네 개 다', EVOLVED, `한 판에 완성형 ${EVOLVED}개`),
  stamp('unfold', '펴기', 1, '돌진을 마친 구겨진 뭉치를 감싸기'),
  stamp('wipe', '닦기', 1, '쏟아진 잉크의 웅덩이를 감싸기'),
  stamp('jam', '종이 걸림', 1, '빨아들이는 파쇄기를 감싸기'),
  stamp('halt', '멈춤', 1, '늘임표에서 멈춘 메트로놈을 감싸기'),
  stamp('untouched', '무결점', UNTOUCHED, `${UNTOUCHED / SECONDS_PER_MINUTE}분 동안 맞지 않기`),
  stamp('won', '승리', 1, '처음 승리하기'),
  stamp('finale', '연주 끝', 1, '오선지에서 처음 승리하기'),
  stamp('thirdCoat', '덧칠 3', COAT, `덧칠 ${COAT}단계에서 승리하기`),
  stamp('crumbs', '가루투성이', RUBBED, `한 판에 지우개로 ${RUBBED}마리 지우기`),
  stamp('stuck', '꼼짝 마', STUCK, `테이프에 붙은 적 ${STUCK}마리를 올가미 한 번에 지우기`),
  stamp('cap', '마개', 1, '원을 그리는 빨간 펜을 감싸 뚜껑 닫기'),
  stamp('proofed', '탈고', 1, '원고지에서 처음 승리하기'),
];

export function stampData(id: StampId): StampData {
  const data = STAMPS.find((item) => item.id === id);
  if (!data) throw new Error(`도장 데이터가 없다: ${id}`);
  return data;
}
