# r1 실행 보고 (Opus 서브에이전트)

네이티브 조작부·title 32곳을 모두 전환했고 `npx eslint src/renderer`는 0건(EXIT=0). 커밋·push·stash·브랜치 변경은 하지 않음.

## 게이트
| 게이트 | 결과 |
|---|---|
| `ruff check .` / `ruff format --check .` | EXIT=0 / EXIT=0 |
| `mypy` | EXIT=1 (시험 파일 12개에 58건, HEAD d235e31과 같은 목록. 이번에 고친 파일에는 없음) |
| `pytest -q` | EXIT=0 (878 통과, 11 건너뜀) |
| `pnpm typecheck` / `pnpm lint` / `pnpm build` | EXIT=0 |
| `pnpm test` | EXIT=0 (95파일 1185건) |

## 항목별 판단
- A 편집기: TimeInput → `Input`, 제목·가수 → `HeaderText`(`EditableText`+`Tooltip`), '맞춰야 할 줄' → 링크 버튼(줄바꿈·왼쪽 정렬). `setTitleEditing(false)`는 `true`를 돌려주기 전에 부르는 순서 유지.
- B 모니터: 어두운 바탕에서 포커스가 보이게 흰 링.
- C 사용법 애니메이션: `IconAction dense`. 위치·반투명 바탕·`motion-reduce:hidden`은 감싼 span.
- D 접기 두 곳: `Collapsible` + 링크 버튼. 공용 부품으로 빼지 않음.
- E 경계·블록·최근 행: grid 부모 안에서 `Tooltip`으로 감쌈. 누르거나 끄는 동안 블록·경계 툴팁 숨김.
- F 스피너: 라이브러리 스피너를 감쌈. 커진 만큼 `KeyModal` 상태 줄이 20 → 23px로 흔들려 span 두 곳에 `align-top`(대기·키 만들기·미리듣기 모두 20px, 자동 시험 없음).
- G 포커스 링: 안쪽(미니맵 손잡이, 글자 칸, 글자 경계, 최근 행) / 바깥(블록, 블록 끝 손잡이, 가나 토글).
- H 음량 숫자칸: `DecimalInput`이 `-0`을 `0`으로 덮어 "-0.5"를 칠 수 없어 값이 `-0`일 때만 문자열로 넘김.
- I 가사 파일: `bridge().openFile`로 경로를 받고 `POST /lyrics/read`로 읽음.

## 라이브러리에서 부족한 점
- `DecimalInput`: 제어 값 `-0`을 "0"으로 덮는다.
- `Tooltip`: children을 `inline-flex`로 감싸 말줄임과 꽉 채우기가 깨져, 매번 grid 부모가 필요하다.
- `EditableText`+`Tooltip`: 저장 뒤 포커스가 돌아올 때 툴팁이 떠서 `HeaderText`에서 막았다.
- `Spinner`: 스스로 `aria-hidden`을 달지 않는다.

## 빈틈
- `HeaderText`: 다른 요소에서 오지 않은 포커스(body에서 바로 Tab, 창 재활성화)에서는 제목·가수 툴팁이 뜨지 않는다.
- 폭 13px 안팎의 아주 좁은 블록은 글자가 블록 밖으로 나온다(전환 전과 같음).
- `editorDom` 시험은 단계가 늘어 제한 시간을 15초 → 60초로 올렸다.

## 변이
수정 34건을 하나씩 되돌려 34건 모두 시험 실패 확인, 원복은 해시로 확인. 요소를 찾는 방식만 맞춘 기존 시험은 따로 변이하지 않음.
