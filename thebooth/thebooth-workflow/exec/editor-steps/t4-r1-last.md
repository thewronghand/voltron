# T4 r1 보고 — 가사 넣기 모달 + 루비 확인

작업 위치: thebooth-code-8 (feat/editor-steps, HEAD 51e2ae6 그대로, 커밋 안 함)

## 변경 파일
- app/src/renderer/src/features/editor/MakeModal.tsx — 가사 단계일 때 모달 제목 "가사 넣기", 푸터 "가사 없이 만들기" → "건너뛰기"
- app/src/renderer/src/features/songs/LyricsEditor.tsx — Stepper·"가사" h2 제거, 라벨 언어/형식/입력·미리보기, 루비 처리 체크박스를 언어·형식 줄로 옮기고 툴팁(Info 아이콘 + aria-describedby + hidden 목록), 미리보기 "총 n개"·블록 번호 숫자만, "다음 · 루비 확인" → "다음", 루비 확인 단계의 확정 로직 제거(확인 필요만 보기·확인 필요 n곳·추정대로 전부 확정·저장 시 "추정 그대로 쓰기" 확인 대화상자), 설명 한 줄 + 사용법 애니메이션
- app/src/renderer/src/features/songs/RubyPreview.tsx — 블록 번호 숫자만, 음절 수 줄·"추정 n곳"·블록별 [확정] 버튼·추정 점선(호박색) 표시 제거
- app/src/renderer/src/features/songs/lyricsEditorLogic.ts — RubyChoice에서 confirmed 제거({ selected }만), 쓰지 않게 된 syllables·syllablesMatch 삭제
- app/src/renderer/src/features/songs/RubyHowTo.tsx (새 파일) — 사용법 반복 애니메이션(순수 SVG)
- app/src/renderer/src/styles.css — ruby-howto-cursor/before/after 키프레임
- 테스트: tests/lyricsEditor.test.ts, tests/lyricsEditorLifecycle.test.tsx, tests/makeFlow.test.tsx, tests/uiMigration.test.tsx, tests/editorDom.test.ts, tests/fixtures/editorDom.tsx

## 판단 사항
1. 플로팅 라벨은 보류함(지시서대로 이 항목만). @thewrong/ui 0.6.0의 Select는 `labelOption: 'appear' | 'sustain'`만 있고, 둘 다 라벨을 필드 **위에** `block text-xs mb-2`로 그린다(input/utils의 getInputLabelClasses). 필드 안에 있다가 위로 떠오르는 플로팅 라벨 모드는 없고, Input도 마찬가지다. 그래서 라벨 문구만 바꾸고 기존의 위쪽 `<label htmlFor>` 구조는 그대로 뒀다. 선택지:
   - (a) thewrong-ui Select(필요하면 Input도)에 플로팅 라벨 variant를 추가하고 버전을 올린 뒤 여기서 쓴다(정공법, 라이브러리 작업)
   - (b) Select의 `label` + `labelOption="sustain"`으로 바꾼다. 라이브러리 라벨로 통일되지만 위치는 지금처럼 위라서 세로 공간은 줄지 않는다
   - (c) 보이는 라벨을 없애고 aria-label만 둔다. 공간은 줄지만 값이 늘 채워져 있어 무슨 필드인지 화면에 안 보인다
   - (d) 지금 상태 유지
2. 루비 처리 툴팁의 불릿: @thewrong/ui Tooltip은 `content: string`에 `whitespace-nowrap`이라 줄바꿈 목록을 못 그린다. 그래서 불릿 두 개를 "• A  • B"처럼 **한 줄**로 이었다(라이브러리 계약 안에서 처리, 타입 캐스팅 같은 우회는 안 함). 세로 목록이 필요하면 라이브러리에서 Tooltip이 ReactNode를 받거나 `whitespace-pre-line`을 쓰도록 바꿔야 한다. InfoTooltip(ReactNode)은 hover만 되고 포커스가 안 되며 포털이 아니어서(모달 안에서 잘릴 수 있음) T3 방식과 맞지 않아 쓰지 않았다. 보조기술용 hidden 설명은 `<ul><li>` 두 개다.
3. 공용 컴포넌트 판단: LyricsEditor는 MakeModal(가사 넣기)과 EditorScreen의 "가사 편집" 모달 두 곳에서만 쓴다(ExportForm 등 다른 곳에는 가사 입력 UI가 없음). 라벨·미리보기·단계 표시 제거·"다음"·루비 확인 변경은 두 곳 모두 맞는 변경이라고 보고 같이 바꿨다. "건너뛰기"와 모달 제목은 MakeModal에만 있다. 가사 편집 모달의 흐름(다음 → 루비 확인 → 이전/저장하고 정렬)은 그대로다.
4. LyricsEditor 안의 "가사" h2도 뺐다. 두 모달 모두 제목("가사 넣기"/"가사 편집")과 겹치기 때문이다.
5. 확정 플래그와 백엔드·저장 형식: **백엔드와 저장 형식에는 확정 플래그가 원래 없다.** editor.json(version 1)과 저장 요청은 `blocks: [{ ruby: number[] }]`(블록별 고른 경계)만 담고, confirmed는 프런트 상태에만 있었다. 저장은 원래도 확정과 상관없이 selected를 보냈다. 그래서 백엔드·저장 형식은 바꾸지 않았고, 예전 .booth·보관함 데이터는 형식 그대로 읽힌다(테스트 추가). 서버 parse의 `uncertain` 필드는 응답에 그대로 남지만 이제 화면에서 쓰지 않는다.
6. 확정 개념을 없애면서 **추정 점선 표시(호박색 점선 밑줄)도 없앴다.** 확정할 수 없으니, 남겨 두면 고친 뒤에도 영원히 "추정"으로 보이게 된다.
7. "건너뛰기"를 눌렀을 때 뜨는 확인 대화상자(가사가 있거나 입력했을 때)는 제목·동작 버튼을 "가사 없이 만들기"로 그대로 뒀다. 결과를 구체적으로 알려 주는 문구라서다.
8. 애니메이션: 커서가 본문 "し"를 눌러 루비가 ほ → ほし가 되고, 루비 "し"를 눌러 다시 내린다(4.8초 반복, 실제 toggleRuby 동작과 같음). 모션을 줄이면 Tailwind `motion-reduce:animate-none`으로 멈추고, 기본 상태인 "누르기 전 장면 + 커서가 본문 し 위"가 보인다. 외부 에셋 없음. role="img"와 aria-label로 사용법을 문장으로 준다.

## 사용자에게 보이는 동작 변경 (before → after)
- 만들기 모달에서 [다음]으로 가사 단계에 가면: 제목이 "만들기"/"다시 만들기" → "가사 넣기". [이전]으로 돌아가면 원래 제목으로 돌아온다.
- 가사 단계(만들기 모달·가사 편집 모달 모두):
  - 상단 "가사" 제목과 "붙여넣기 › 루비 확인" 단계 표시 → 없음
  - 라벨 "가사 언어 / 가사 형식 / 가사 붙여넣기" → "언어 / 형식 / 입력", "나눈 결과" → "미리보기"
  - 일본어 + 세 줄 형식일 때: 입력란 아래에 있던 루비 처리 체크박스와 설명문 → 언어·형식 셀렉트 오른쪽 같은 줄에 체크박스 + (i) 아이콘. 툴팁은 "• 일본어 가사 입력 시 후리가나 표시 지원  • 가사 정렬 후 루비 처리 확인 및 수정 가능"(한 줄)
  - 미리보기 요약 "40블록 · 자동: 원문·발음·번역 세 줄 형식 · 섹션 0개, 각주 0개 제거" → "총 40개". 블록 머리 "7번째 블록" → "7"
  - 루비를 켰을 때 버튼 "다음 · 루비 확인" → "다음"
- 만들기 모달 가사 단계 푸터: "가사 없이 만들기" → "건너뛰기"
- 루비 확인 단계:
  - 설명 → 한 줄: "자동으로 루비 처리된 결과를 확인하고, 수동으로 수정할 수 있습니다. 수정할 게 없으면 '다음'으로 넘어가 주세요." 왼쪽에 사용법 애니메이션
  - "확인 필요만 보기" 체크(기본 켜짐), "확인 필요 n곳", "추정대로 전부 확정" → 없음. 처음부터 **모든 블록**이 보인다(전에는 기본으로 불확실 블록만 보였음)
  - 블록마다 "✓/차이 원문 약 n음절 · 발음 n음절", "추정 n곳", [확정] → 없음. 블록 머리 "n번째 블록" → "n"
  - 추정 경계의 호박색 점선 밑줄 → 없음(모든 가나가 같은 모양, hover 강조만)
  - 확인 안 한 추정이 남은 채 [만들기]/[저장하고 정렬]을 누르면: 전에는 "추정 그대로 쓰기" 확인 대화상자가 떴음 → 이제 묻지 않고 바로 저장·진행. 저장 값은 전과 같다(보이는 루비 그대로)
- 루비 확인 단계의 진행 버튼 이름("만들기"/"저장하고 정렬")은 그대로다. [다음] 뒤 흐름은 T5 범위라 손대지 않았다.

## 테스트·변이
추가하거나 고친 테스트: 제목 "가사 넣기"와 [이전] 시 복귀(첫 만들기·다시 만들기), "건너뛰기", 라벨 언어/형식/입력·미리보기, "총 n개", 블록 번호 숫자, 체크박스가 언어 셀렉트와 같은 줄에 있음, 툴팁 불릿 문구, aria-describedby → hidden 설명, "다음", 단계 표시·h2 없음, 루비 확인에서 확정 없이 바로 저장(대화상자 없음), 모든 블록 표시, 추정값(불확실 포함)과 고친 값이 저장 요청에 그대로 들어감, 예전 저장 형식 읽기, RubyPreview 번호·음절·추정·확정·점선 없음, 애니메이션(무한 반복 키프레임이 styles.css에 있음, motion-reduce:animate-none, 정지 프레임 = 누르기 전 장면 + 커서 본문 위). Electron DOM 테스트(editorDom)는 가사 편집 모달에 단계 표시가 없고 입력 라벨이 "입력"인지 확인하도록 바꿨다(이 Mac에서 실제로 돌아 통과).

변이: 고친 코드를 하나씩 되돌리고 관련 테스트를 돌렸다. 13개 모두 EXIT=1(빨간불)이고, 다 돌린 뒤 원본으로 복원했다(diff로 확인).
모달 제목 / 건너뛰기 문구 / "다음" 문구 / 확정 확인 대화상자 부활 / "총 n개" / 미리보기 번호 / 언어 라벨 / 툴팁 hidden 제거 / aria-describedby 제거 / 불확실 블록만 표시 / RubyPreview 번호 / reduced-motion 클래스 제거 / 정지 프레임 opacity 제거 / 고친 루비 반영 안 함

## 빈틈·TODO
- 플로팅 라벨 보류(위 1번의 선택지 중 결정 필요)
- 툴팁 불릿이 세로 목록이 아니라 한 줄(위 2번)
- 실제 화면(앱 실행)에서 배치를 눈으로 확인하지 않았다: 체크박스 줄의 세로 정렬(h-control-medium으로 셀렉트 높이에 맞춤), 애니메이션 좌표(SVG 글자 위치는 추정값이라 커서 끝이 し에 정확히 닿는지 실측 안 함), 한 줄 툴팁 폭
- 만들기 모달 푸터 구분선(피드백 4의 하위 항목)은 T3에서 이미 border-slate-200과 본문 아래 여백으로 처리돼 있어 손대지 않았다
- 루비 확인 단계 aria-label에는 "n번째 블록 …"이 남아 있다(스크린리더 문맥용, 화면에는 안 보임)

## 게이트 (thebooth-code-8)
- cd app && npm run typecheck — EXIT=0
- npm run lint — EXIT=0
- npm test — EXIT=0 (71 files, 777 tests)
- uv run pytest -q — EXIT=0 (812 passed, 11 skipped)
- uv run ruff check — EXIT=0
- uv run mypy src — EXIT=0
- 게이트 뒤: ~/Library/Logs/thebooth/align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps, HEAD 51e2ae6
