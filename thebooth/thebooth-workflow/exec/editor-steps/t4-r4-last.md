# T4 r4 보고 — 불확실 추정 점선 되살리기(사용자 결정 반영)

작업 위치: thebooth-code-8 (feat/editor-steps, HEAD c2ad29c 그대로, 커밋 안 함)

## 변경 파일
- app/src/renderer/src/features/songs/RubyPreview.tsx — 서버의 group.uncertain을 다시 써서 가나 버튼에 약한 점선(`UNCERTAIN_CLASS_NAME`)을 긋는다. `edited` prop(고친 묶음 번호 집합)이 있으면 그 묶음은 긋지 않는다. onChange가 고친 묶음 번호를 함께 넘긴다.
- app/src/renderer/src/features/songs/LyricsEditor.tsx — 블록별로 고친 묶음을 화면 상태(`edited`, Map<블록 index, Set<묶음 index>>)로 기록하고 RubyPreview에 넘긴다. 가사를 다시 나누면(parse 결과가 오면) 비운다.
- app/tests/uiMigration.test.tsx, app/tests/lyricsEditorLifecycle.test.tsx

## 처리·판단
1. "약하게"의 기준: r1 이전 방식은 `border-b-2 border-dashed border-amber-600 text-amber-800`(굵은 2px 호박색 선 + 호박색 글자)였다. 이번에는 `border-b border-dashed border-slate-400`으로 했다. 1px 회색 점선이고 글자색은 바꾸지 않는다. 점선이라는 모양으로 "여기는 다르다"는 건 보이지만, 경고색을 쓰지 않아 오류처럼 보이지 않는다. hover 강조(indigo-100 배경)는 그대로다.
2. 고친 뒤 점선: 권장대로 했다. 사용자가 그 묶음의 가나를 한 번이라도 누르면 그 묶음의 점선만 뗀다. 원래 값으로 되돌려도 다시 긋지 않는다("확인함"으로 본다). 같은 블록의 다른 불확실 묶음은 그대로 남는다. 이 기록은 화면 상태에만 있고, 저장 요청·editor.json 형식은 바뀌지 않는다(테스트로 저장 body를 정확히 비교). 가사를 다시 나누거나(입력·언어·형식·루비 처리 변경) 모달을 새로 열면 기록이 비고, 점선은 추정 기준으로 다시 그려진다. 확정 로직(확정 버튼·확인 필요 n곳·저장 시 확인)은 되살리지 않았다.
3. 접근성: 점선은 시각 보조로만 두고 낭독은 추가하지 않았다. 가나 버튼의 aria-label이 이미 길고("n번째 블록 m번째 한자 묶음의 루비 경계 k"), 사용자 결정이 "글자 없이"였으며, 저장에 영향이 없는 힌트라서다. 필요하면 sr-only로 "추정"을 덧붙이는 정도로 나중에 추가할 수 있다.
4. "추정 n곳" 같은 문구는 다시 넣지 않았다(테스트로 '추정'·'확정'·'음절' 문구가 없음을 계속 확인).

## 동작 변경 (before → after)
- 루비 확인 단계에서 서버 추정이 불확실한 한자 묶음의 가나(루비에 올라간 것과 본문에 남은 것 모두):
  - r1~r3: 아무 표시 없음
  - r4: 1px 회색 점선 밑줄. 문구·개수 표시는 없음
  - (r1 이전: 2px 호박색 점선 + 호박색 글자, 확정하면 사라짐)
- 불확실 묶음의 가나를 한 번이라도 누르면: 그 묶음의 점선이 사라진다(되돌려도 다시 생기지 않는다). 확실한 묶음에는 처음부터 점선이 없다.
- 저장·만들기 결과: 변화 없음(보이는 루비 그대로 저장).

## 테스트·변이
- 테스트:
  - 불확실 묶음의 가나 두 개에만 점선이 있고, 확실한 묶음에는 없으며, 호박색·2px 선이 없다
  - edited에 그 묶음이 있으면 점선이 없다
  - LyricsEditor에서 고치면 그 블록의 edited에 묶음 번호가 들어가고 다른 블록은 없다
  - 저장 요청 body가 정확히 { text, language, ruby, format, blocks }이다
  - 가사를 다시 나누면 edited가 비워진다
- 변이(되돌리고 관련 테스트 실행 → 복원, diff 확인): 점선 안 그음 / 고쳐도 점선 유지 / 확실한 묶음도 그음 / 고친 묶음 기록 안 함 / 다시 나눌 때 초기화 안 함 — 5개 모두 EXIT=1. 마지막 항목은 처음에 EXIT=0이라 테스트(다시 나누기 후 edited 비움)를 추가했고, 다시 돌려 EXIT=1을 확인했다.

## 게이트 (thebooth-code-8)
- npm run typecheck — EXIT=0
- npm run lint — EXIT=0
- npm test — EXIT=0 (71 files, 780 tests)
- uv run pytest -q — EXIT=0 (812 passed, 11 skipped)
- uv run ruff check — EXIT=0
- uv run mypy src — EXIT=0
- 게이트 뒤: align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps, HEAD c2ad29c

## 빈틈
- 실제 화면에서 점선 강도(회색 1px이 루비 rt 안 작은 글씨에서도 보이는지)를 눈으로 확인하지 않았다.
