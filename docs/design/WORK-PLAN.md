# 여백 (MARGIN) — 1.1 작업 분할

조율 세션은 설계와 검토만 한다. 구현은 하위 세션이 한다. 1.0의 분할은 커밋 `24d43bd`에 남아 있다.
모든 하위 세션은 [UPDATE-1.md](UPDATE-1.md) · [GAME.md](GAME.md) · [ARCHITECTURE.md](ARCHITECTURE.md)를 읽고 시작한다.
**U2와 U3은 ARCHITECTURE.md 8절의 계약만 보고 동시에 작업한다.**

| 단계 | 내용 | 브랜치 |
| --- | --- | --- |
| U1 | 계약 · 이어하기 · GAME.md | `claude/update-u1` |
| U2 | 규칙 | U1이 합쳐진 뒤 |
| U3 | 화면 · 그림 · 소리 | U1이 합쳐진 뒤 |
| U4 | 통합 점검 · 밸런스 · 성능 | U2 · U3이 합쳐진 뒤 |

U1 ~ U3은 균형을 맞추지 않는다. 수치는 UPDATE-1.md의 시작값을 `data/`에 두고, 시험은 수치를 박지 않고 `data/`를 읽는다.
작업 단위마다 조율 세션이 검토한 뒤 PR을 만들어 바로 병합한다. 하위 세션은 PR을 만들지 않는다.
`main`에 합치면 바로 배포되므로 단위마다 혼자서도 동작해야 하고, 규칙 · 수치를 바꾸는 단위는 `RULES_VERSION`을 올린다.

## 파일 담당

| 파일 | U2 | U3 |
| --- | --- | --- |
| `src/sim/**` | 담당 | 건드리지 않는다 |
| `src/data/**`의 수치와 규칙 | 담당 | |
| `src/data/inks.ts` · `settings.ts` · `stat-labels.ts` · 도장과 단계의 이름 · 글 | | 담당 |
| `src/ui/**` · `src/render/**` · `src/audio/**` · `src/app/**` | 건드리지 않는다 | 담당 |
| `tools/sim/**` · `tools/sim-run.ts` | 담당 | |
| `tools/look/**` · `tools/*.mjs` | | 담당 |
| `tests/` | `bosses` · `combat` · `content` · `evolutions` · `loop` · `rules` · `run` · `weapons` · `helpers` | `audio` · `browser` · `cards` · `flow` · `game` · `profile` · `render` · `render-scene` · `resume` |
| `CLAUDE.md`의 코드 지도 | 더하거나 옮긴 `sim` · `data` 파일 | 더하거나 옮긴 나머지 파일 |
| `docs/design/GAME.md` | 2 · 5 · 6 · 7 · 9 · 10절 | 3 · 11 · 12절 |

- `src/sim/types/`와 `src/data/schema/`는 둘 다 **추가만** 한다. 서로에게 필요한 칸이면 보고에 적는다.
- 상대 담당의 파일이 꼭 바뀌어야 하면 고치지 말고 보고한다.
- 같은 파일이 겹치면 나중에 합치는 쪽이 푼다.

## 구조

UPDATE-1.md 8.0절의 원칙을 따른다. 손댈 곳을 먼저 정리해 **따로 커밋**하고(동작 변화 없음) 기능을 더한다.
파일을 더하거나 옮기면 `CLAUDE.md`의 코드 지도를 같은 커밋에서 고친다(`tests/map.test.ts`가 확인한다).
각자 처음에 나눌 곳:

- U2: `sim/systems/lasso.ts`에 감싸기와 덧그리기를 모두 넣지 말고 `systems/`에 파일을 나눈다. 도장 판정도 따로 둔다.
- U3: `render/hazards.ts` · `render/zones.ts`(200줄 이상)와 `render/effect-events.ts`는 새 연출을 더하기 전에 나눈다.

## U2 — 규칙

- 감싸기(UPDATE-1.md 2절): 보스 파일이 `wrap.open`을 매 틱 정하고, 올가미가 닫힐 때 판정한다. 몸 전체가 고리 안에 있어야 한다
  (평소 피해의 '닿으면'과 다르다). `held` 동안 이동 · 패턴이 멈추고 모든 피해에 `damageRate`를 곱한다.
- 도구 3종의 효과. 수치는 `state.mods`에 이미 들어온다.
- 덧칠: `tierRules(state.config.tier)`. 등장 수 · 체력 · 올가미 피해 · 회복 · 보스 간격 · 재사용 · `earnedGold`.
- 도장 판정: 조건이 되면 `stats.stamps`에 넣고 `stamp` 이벤트를 낸다. `config.stamps`에 있는 것은 건너뛴다.
  도장 골드는 app이 준다. `승리` · `덧칠 3`은 이긴 틱에 `end`와 함께 낸다.
- 스테이플러 조준 · 형광펜 경험치(`LOOP.markedXpRate`) · 별 바로 흡수(UPDATE-1.md 6.1절).
- `tests/resume.test.ts`(U3 담당이지만 지키는 것은 `GameState`)가 깨지면 새로 넣은 값이 JSON에서 깨지는 것이다.

## U3 — 화면 · 그림 · 소리

- 이어하기: 동작하는 버튼과 확인 화면(`discard`)은 U1이 만들었다. 모양을 다듬는다.
- 덧칠 고르기: `actions.start(character, tier)`가 받는다. 고를 수 있는 단계는 `maxTier()`. 결과의 단계는 `settlement.tier`.
- 도장첩: `Profile.stamps`. 결과의 새 도장은 `settlement.stamps`이고 골드(`STAMP_GOLD`씩)는 `earned`와 **따로** 더해져 있다.
- 선 색: `settings.ink`를 render에 잇고 설정 화면에 줄을 더한다. 바꾸기(`adjust('ink', ±1)`)와 해금은 동작한다.
- 첫 판 안내: `Profile.guides`에 본 것을 적는다. 바꿀 때는 `Archive.update()`를 쓴다.
- 새 이벤트의 연출과 소리: `attack` · `erase` · `wrap` · `echo` · `stamp`. 상태 `wrap.open` · `held` · `echoes`.
- 새 화면은 `src/ui/screens/`에 파일 하나로 더하고, 넘길 값은 `app/screen-data.ts`, 동작은 `app/game.ts`에 둔다.

## U4 — 통합 · 밸런스 · 성능

UPDATE-1.md 6.1절의 U4 항목 · 6.3절 · 9절. 합친 뒤 `npm run full` · `node tools/look.mjs` · 봇을 돌린다.

## 하위 세션 보고 형식

1. 한 것 / 못 한 것
2. `npm run check` 결과
3. 계약 변경과 상대 세션이 알아야 할 것
4. 설계와 다르게 한 것과 이유
5. 직접 확인하지 못한 것
6. 커밋 ID

## 검토 항목 (조율 세션)

- `npm run check`와 `npm run full`을 직접 다시 돌린다. 빌드를 열어 스크린숏으로 확인한다(1366×768 · 1920×1080).
- 1.0의 저장(`margin.v1`)이 그대로 읽히는지, 의존 규칙 · 파일 길이 · 박힌 숫자 · `Math.random`.
- 시험이 실제 규칙을 확인하는지(통과시키려고 약하게 만들지 않았는지), GAME.md와 다른 동작.
- 문제가 있으면 같은 하위 세션에 돌려보낸다. 조율 세션이 직접 고치지 않는다.
