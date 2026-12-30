/**
 * 소리의 입구. 1단계에서는 아무 소리도 내지 않는다.
 *
 * app은 이미 아래 셋을 제때 부른다. 2B는 이 폴더 안에서만 속을 채우면 된다.
 * 각 함수가 받는 값은 app/ports.ts의 AudioPort에 있다.
 */
export function createAudio() {
  return {
    /** 첫 키 입력이나 클릭 때 한 번 */
    unlock(): void {},
    /** step · choose · reroll 직후마다: (events, state) */
    consume(): void {},
    /** 시작할 때, M을 누를 때, F9로 숨기거나 되돌릴 때: (settings, muted) */
    configure(): void {},
  };
}
