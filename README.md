# 여백 (MARGIN)

종이 위의 낙서들 사이에서 버티는 게임. 이동만 하면 된다. 무기는 저절로 나가고,
**지나온 잉크 선으로 고리를 만들면 안에 갇힌 것이 지워진다.**

**플레이: <https://armydoyun.github.io/field-survivor/>** (PC 브라우저 · 키보드나 마우스 · 휴대폰 가로 화면)

한 판 15분. 무기 10종과 완성형 20, 도구 11, 보스 5, 캐릭터 6, 지면 3. 첫 지면의 마지막 상대는 파쇄기다.
한 번 이기면 두 번째 지면 '오선지'가 열린다. 음표들이 박자에 맞춰 움직이고, 마지막에 메트로놈이 기다린다.
오선지를 이기면 세 번째 지면 '원고지'가 열린다. 문장 부호와 글씨가 저마다 다른 문제를 내고, 마지막에 빨간 펜이 기다린다.
외부 이미지도 서버도 없다. HTML 한 파일이 전부이고, 기록은 그 브라우저에만 저장된다.

처음 켜면 1분짜리 연습장이 먼저 열린다(건너뛸 수 있다). 제목의 '도감'에는 만난 적 · 보스와 무기 · 도구 · 캐릭터 · 조작이 정리되어 있고, 일시정지에서도 열린다.

휴대폰에서는 가로 화면으로 플레이할 수 있다(아무 곳에나 손가락을 대고 밀어 이동, 두 번 톡 치면 그 자리까지). 세로 화면과 앱 설치는 지원하지 않는다.

| 키             | 동작                                            |
| -------------- | ----------------------------------------------- |
| WASD · 방향키  | 이동. 메뉴에서는 고르기                         |
| 마우스 왼쪽    | 누르고 있으면 그쪽으로, 짧게 누르면 그 자리까지 |
| 1 2 3 · 마우스 | 레벨업 선택                                     |
| R              | 선택지 새로고침                                 |
| ESC · P        | 일시정지 · 뒤로                                 |
| M              | 소리 켜기 · 끄기(처음에는 꺼짐)                 |
| F9             | 즉시 숨기기: 멈추고 음소거하고 흰 화면으로 바꿈 |

## 실행

Node 22 이상.

```sh
npm ci
npm run build   # deploy/index.html 한 파일. 두 번 눌러 바로 연다
npm run check   # 타입 + lint + 형식 + 테스트 + 빌드
```

`main`에 합쳐지면 `.github/workflows/pages.yml`이 같은 검사를 통과한 빌드를 GitHub Pages에 올린다.
저장소 설정의 Pages → Source가 'GitHub Actions'여야 한다.

| 도구                                 | 하는 일                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run sim -- 12 20`               | 봇 자동 플레이(판 수, 최대 분). `loop` · `kite` · `god` · `meta`                                                                      |
| `npm run sim -- stage=staff`         | 지면(`staff` 오선지 · `manuscript` 원고지). 다른 인자와 함께 쓴다                                                                     |
| `npm run sim -- weapons`             | 무기를 하나만 들었을 때의 힘                                                                                                          |
| `npm run sim -- char=drafter`        | 모든 판을 한 캐릭터로. 없으면 시드마다 돌아가며 고른다                                                                                |
| `npm run sim -- arm=tape`            | 이 무기를 시작 무기에 더해 Lv3으로 들고 시작한다                                                                                      |
| `npm run sim -- wraps`               | 보스마다 감싸기가 얼마나 되는지(손의 솜씨 셋)                                                                                         |
| `npm run play -- 180 test-results/p` | 빌드한 파일을 Chromium에서 실제 키로 진행. Playwright 필요                                                                            |
| `npm run first -- 6`                 | 첫 올가미 처치와 첫 레벨업까지 걸리는 시간. Playwright 필요                                                                           |
| `npm run full`                       | 처음 한 판(보스 셋 · 구매) → 완성형 20 → 덧칠 · 감싸기 · 도장 · 이어하기 → 오선지 → 원고지 → 휴대폰을 빨리 돌려 점검. Playwright 필요 |
| `node tools/look.mjs`                | 모든 그림 · 소리 점검과 그리기 시간. Playwright 필요                                                                                  |
| `deploy/index.html#debug=staff`      | 시험용: 잠겨 있어도 새 판이 '오선지'(`manuscript`면 원고지)에서 시작한다                                                              |
| `deploy/index.html#debug`            | 콘솔에서 `marginRun()`으로 지금 판의 상태를 읽는다                                                                                    |

## 문서

- [코드 지도](CLAUDE.md): 무엇을 고치려면 어느 파일
- [게임 설계](docs/design/GAME.md)
- [코드 구조와 계약](docs/design/ARCHITECTURE.md)
- [작업 분할](docs/design/WORK-PLAN.md)

## 늘리는 법

- 무기: `src/sim/weapons/이름.ts` + `weapons/index.ts` 한 줄 + `src/data/weapons.ts` 수치
- 적: `src/sim/enemies/이름.ts` + `enemies/index.ts` 한 줄 + `src/data/enemies.ts` 수치 + `src/data/stages/`의 지면
- 도구 · 영구 강화 · 캐릭터: 데이터 한 줄. `Modifiers`에 있는 칸이면 코드 없이 적용된다
