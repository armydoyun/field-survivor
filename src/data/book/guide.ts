/** 도감 '그 밖'의 글: 큰 고리의 보상 · 상태 표시 · 문구 아이템 · 지면 사건 · 조작키. 수치는 data/에서 읽는다. */
import { BEAT_GAME, BOX, QUIZ, SPELLING } from '../events.ts';
import { HUSH, PROOF, QUICK } from '../habits.ts';
import { CANDY_HEAL, ELITE_ITEM_CHANCE } from '../items.ts';
import { LOOP } from '../rules.ts';
import type { FoeStatusId, ItemId, MyStatusId } from '../schema.ts';

/** [이름, 글] */
export type Line = readonly [string, string];

export const BIG_LOOP_TEXT: readonly Line[] = [
  [`${LOOP.starKills}마리`, `별(경험치 ${LOOP.starXp})이 생기고 체력이 ${LOOP.starHeal} 찹니다.`],
  [`${LOOP.bigKills}마리`, '둘레의 남은 적을 밀쳐 냅니다. 보스와 무거운 적은 밀리지 않습니다.'],
  [`${LOOP.hugeKills}마리`, '바닥의 경험치와 별을 모두 끌어옵니다.'],
];

export const STATUS_TEXT: Record<FoeStatusId | MyStatusId, Line> = {
  slow: ['느려짐', '발밑의 자국. 풀이 묻었거나 지우개 가루를 밟았습니다.'],
  stun: ['멈칫', '몸에 박힌 심. 스테이플러나 테이프에 잠깐 붙들렸습니다.'],
  check: [
    '교정 표시',
    `초록 표시. 교정자의 선이 스친 적은 지울 때 경험치가 ${PROOF.xpRate}배입니다.`,
  ],
  hush: ['정숙', `머리 위의 말줄임. 사서의 고리 곁에서 ${HUSH.hold}초 멈춥니다.`],
  fast: ['빨라짐', `몸 뒤의 속도선. 개구쟁이가 적을 지우면 ${QUICK.hold}초 빨라집니다.`],
};

export const ITEM_TEXT: Record<ItemId, string> = {
  candy: `체력 ${CANDY_HEAL}을 채웁니다.`,
  broom: '바닥의 경험치와 별이 어디에 있든 끌려옵니다.',
  whiteout: '화면 안의 보통 적과 빨간 점을 지웁니다. 정예와 보스는 남습니다.',
};

export const ITEM_SOURCE = `걸어가서 줍습니다. 낙서 상자를 열면 나오고, 정예를 지우면 ${Math.round(ELITE_ITEM_CHANCE * 100)}%로 떨어집니다.`;

export type EventId = 'box' | 'quiz' | 'beat' | 'spelling';

export const EVENT_TEXT: Record<EventId, Line> = {
  box: ['낙서 상자', `${BOX.life}초 안에 고리로 통째로 감싸면 열립니다.`],
  quiz: ['빈칸 문제', `${QUIZ.time}초 안에 점선 칸 ${QUIZ.blanks}개를 모두 감싸면 도장 상자.`],
  beat: [
    '박자 맞추기',
    `${BEAT_GAME.time}초 동안 박에 맞춰 닫은 고리는 피해와 경험치가 ${BEAT_GAME.damage}배. ${BEAT_GAME.goal}번 맞추면 도장 상자.`,
  ],
  spelling: [
    '맞춤법',
    `${SPELLING.time}초 동안 ${SPELLING.rounds}문제. 틀린 글자만 감싸 ${SPELLING.goal}문제를 맞히면 도장 상자.`,
  ],
};

export const KEY_TEXT: { keyboard: readonly Line[]; touch: readonly Line[] } = {
  keyboard: [
    ['움직이기', 'WASD · 방향키. 마우스는 갈 곳을 누릅니다.'],
    ['카드 고르기', '1 · 2 · 3 또는 누르기. R은 새로고침.'],
    ['일시정지', 'ESC · P'],
    ['소리', 'M'],
    ['숨기기', 'F9를 누르면 흰 화면, 다시 누르면 돌아옵니다.'],
  ],
  touch: [
    ['움직이기', '아무 곳에나 손가락을 대고 밉니다.'],
    ['갈 곳 정하기', '두 번 톡 치면 그 자리까지 갑니다.'],
    ['카드 고르기', '카드를 누릅니다.'],
    ['일시정지', '오른쪽 위의 버튼'],
  ],
};
