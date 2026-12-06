# T3 r3 실행 보고 (executor)

작업 위치: thebooth-code-8, feat/editor-steps (HEAD 6ba580d 그대로, 커밋 안 함)

## 결론
- 항목 1(드롭다운 항목 안 + 설치 버튼): **구현하지 않음**. @thewrong/ui 0.6.0 Select가 항목 안 상호작용을 지원하지 않는다(아래 근거). 지시대로 멈추고 선택지를 적는다. "필요한 모델 … [환경 설정]" 안내 문구도 그대로 둠(설치 위치가 아직 환경 설정뿐이라서).
- 항목 2(결과 플레이어 원곡 듣기·반복): 구현. 항목 3 중 원곡·반복 테스트 추가.

## 항목 1 — 라이브러리 확인 근거 (node_modules/@thewrong/ui/dist/components/select)
- `SelectOption` 타입: `label: string`, `description?: string`, `trailing?: string`, `disabled?` 뿐. 항목 렌더 함수(renderOption 등)나 ReactNode 슬롯이 없다(types.d.ts:121-135).
- 구현(Select.esm.js:277-311): 항목은 `role="option"` div이고 `onClick`·`onKeyDown(Enter/Space)`이 곧 선택(`J(value)`)이다. trailing은 `<span>{t.trailing}</span>`로 그냥 그린다.
- 그래서 넣으려면 `trailing`에 타입 단언으로 ReactNode(버튼)를 밀어 넣어야 하고, 그때 문제:
  - 클릭이 항목 onClick으로 번져 선택된다(버튼에서 stopPropagation은 가능하지만 floating-ui 목록 탐색·닫힘 처리와 얽힘).
  - 키보드: 목록은 floating-ui listNavigation으로 항목만 roving tabIndex로 오가고, 항목 안 버튼에 닿을 방법이 없다(Enter/Space는 항목 선택). 비활성(미설치) 항목은 aria-disabled라 활성 항목 탐색에서도 건너뛸 수 있다.
  - role=option 안 대화형 요소는 ARIA 규칙 위반(낭독기가 버튼으로 다루지 않음).
  → 지시서가 말한 "억지 우회"에 해당해 구현하지 않았다.

### 선택지
A. **라이브러리에 항목 액션 슬롯 추가** (@thewrong/ui, thewrong-ui 레포): 예) `SelectOption.action?: { label: string; icon: ReactNode; onSelect: () => void; busy?: string }` 또는 `renderTrailing(option)`. 라이브러리가 클릭 전파 차단·키보드(예: 항목에서 → 키 또는 별도 키로 액션 포커스, 또는 비활성 항목도 포커스 가능)·aria(액션을 option 밖 형제 버튼으로 두는 grid/listbox 패턴)를 책임진다. 장점: 사용자가 원한 그대로(드롭다운 안 +). 단점: 라이브러리 작업·릴리스가 먼저 필요, 접근성 패턴 설계 비용.
B. **드롭다운 바로 옆 + 버튼**(thebooth만): 지금 고른/고르려는 모델이 미설치일 때, 혹은 미설치 모델이 하나라도 있으면 드롭다운 오른쪽에 "설치" 아이콘 버튼(IconAction plus) + 진행 %/오류 한 줄. 미설치 항목은 지금처럼 비활성이라 고를 수 없으므로, 옆 버튼은 "어떤 모델을 받을지"를 따로 정해야 한다 → 미설치 항목을 선택 가능하게 바꾸고(선택하면 [다음]이 막히고 옆에 + 설치 표시) 그 모델을 받게 하는 방식이 자연스럽다. 장점: 라이브러리 무변경, 바로 가능. 단점: "드롭다운 안"이 아님, 미설치 모델 선택 허용 정책 변경 필요.
C. **드롭다운 아래 미설치 모델 목록 줄**: 섹션 안에 "받을 수 있는 모델: melband-roformer-karaoke 1.7GB [+]"처럼 미설치 모델마다 한 줄. 장점: 라이브러리 무변경, 어떤 모델을 받는지 분명. 단점: 세로 공간, 드롭다운과 정보 중복.

참고(어느 안이든): 받기 API는 `api.pullModel(id)` + `useJob(jobId)` 진행 스트림(환경 설정 ModelRow·r1 이전 TastePanel과 같음), 완료 후 `useModels().refresh`. **사이드카 `POST /models/{id}/pull`은 같은 모델 중복 받기를 막지 않는다**(server.py:525-548 — force가 아니면 확인 없이 `queue.submit`하고 `pull_jobs[model_id]`를 덮어씀). 환경 설정과 만들기 모달에서 같은 모델을 동시에 누르면 두 작업이 나간다 → 구현 시 서버에서 진행 중 pull job 재사용(또는 409) 추가가 필요하다고 판단.

## 항목 2 처리
- TastePanel 결과 플레이어 듣기 선택에 "원곡" 라디오 추가(MR·보컬 옆). 상태 기계의 기존 `source` 소리(같은 구간 `tasteSource(songId, 구간 시작)`, 같은 위치 전환, `attenuationFor` 공통 감쇠)를 그대로 씀.
- "반복 켬/끔" 토글 버튼(aria-label "맛보기 반복", aria-pressed) 추가, 상태 기계 `toggleLoop` 재사용(재생 중이면 소스 loop만 바꿈).
- 둘 다 결과가 있을 때만 켜짐(나머지 결과 플레이어 컨트롤과 같음). 원곡 라디오와 반복은 라디오 fieldset 옆 같은 줄.

## 변경 파일 (app/)
- src/renderer/src/features/editor/TastePanel.tsx
- tests/tastePanel.test.tsx (2건 추가: 원곡 비교 / 반복)

## 동작 변경 (before → after)
- [생성] 결과가 있을 때 결과 플레이어: 듣기 "MR / 보컬" → "MR / 보컬 / 원곡" + [반복 끔] 버튼. 원곡을 고르면 같은 20초 구간의 원곡을 같은 위치에서, MR·보컬과 같은 음량 기준으로 튼다. 반복을 켜면 결과 구간을 반복 재생.
- 드롭다운·"필요한 모델" 안내: 변경 없음(항목 1 미구현).

## 변이 (되돌린 뒤 tastePanel 실행 → 모두 EXIT 1, 원복 확인)
- 원곡 라디오가 MR을 고르게 → '결과 플레이어에서 원곡을…' 실패
- 반복 버튼 onClick 비움 → '반복 토글은…' 실패
- 원곡 감쇠를 1로(attenuationFor 무시) → '결과 플레이어에서 원곡을…' 실패

## 빈틈
- 항목 1 전체(설치 버튼·진행·실패·키보드 테스트)는 미구현 — 선택지 결정 필요.
- 원곡·반복은 가짜 AudioContext로만 확인, 실제 앱 청취 안 함.

## 게이트 (thebooth-code-8)
- npm run typecheck EXIT=0 / npm run lint EXIT=0 / npm test EXIT=0 (71 files, 770 tests)
- uv run pytest -q EXIT=0 (812 passed, 11 skipped) / uv run ruff check EXIT=0 / uv run mypy src EXIT=0
- 게이트 뒤: align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD 6ba580d).
