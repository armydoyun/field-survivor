# 여백 (MARGIN)

종이 위의 낙서들 사이에서 버티는 게임. 이동만 하면 된다. 무기는 저절로 나가고,
**지나온 잉크 선으로 고리를 만들면 안에 갇힌 것이 지워진다.**

지금은 1단계(뼈대 + 손맛 시제품)다. 캐릭터 1, 무기 2, 도구 3, 적 3까지 있고 판은 죽을 때까지 이어진다.

| 키             | 동작               |
| -------------- | ------------------ |
| WASD · 방향키  | 이동               |
| 1 2 3 · 마우스 | 레벨업 선택        |
| R              | 선택지 새로고침    |
| ESC · P        | 일시정지           |
| M              | 소리(2단계에 추가) |
| F9             | 즉시 숨기기        |

## 실행

Node 22 이상.

```sh
npm ci
npm run build   # deploy/index.html 한 파일. 두 번 눌러 바로 연다
npm run check   # 타입 + lint + 형식 + 테스트 + 빌드
```

| 도구                                 | 하는 일                                                     |
| ------------------------------------ | ----------------------------------------------------------- |
| `npm run sim -- 6 8 loop`            | 봇 자동 플레이(판 수, 최대 분, `loop` 또는 `kite`)          |
| `npm run play -- 180 test-results/p` | 빌드한 파일을 Chromium에서 실제 키로 진행. Playwright 필요  |
| `npm run first -- 6`                 | 첫 올가미 처치와 첫 레벨업까지 걸리는 시간. Playwright 필요 |
| `deploy/index.html#debug`            | 콘솔에서 `marginRun()`으로 지금 판의 상태를 읽는다          |

## 문서

- [게임 설계](docs/design/GAME.md)
- [코드 구조와 계약](docs/design/ARCHITECTURE.md)
- [작업 분할](docs/design/WORK-PLAN.md)

## 늘리는 법

- 무기: `src/sim/weapons/이름.ts` + `weapons/index.ts` 한 줄 + `src/data/weapons.ts` 수치
- 적: `src/sim/enemies/이름.ts` + `enemies/index.ts` 한 줄 + `src/data/enemies.ts` 수치 + `src/data/waves.ts`
- 도구 · 영구 강화 · 캐릭터: 데이터 한 줄. `Modifiers`에 있는 칸이면 코드 없이 적용된다
