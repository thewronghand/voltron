# 편집기 입력란 반영·실패

## 커밋 실패(invalid)는 커밋 안에서 동기로 알리고 ref에 둔다
- 결정: 시각·초 입력란이 커밋(blur)에 실패해 초안이 남았는지는 렌더 후 effect가 아니라 커밋 안에서 바로 알리고, 편집기는 그 목록을 ref로 들고 있다. 반영 전 초안이 있는지(editing)는 렌더 후 effect로 알린다.
- 이유: 떠나기 체인의 settle이 blur 직후 바로 읽는다.
- 관련 코드: `app/src/renderer/src/features/editor/DraftInputs.tsx` `useEditingReport`, `TimeInput`, `SecondsInput`, `app/src/renderer/src/features/editor/useInputDrafts.ts` `invalidInputs`, `app/src/renderer/src/features/editor/unsavedWork.ts` `settleForChain`.

## 저장 안 한 타이밍은 ref로 읽어 저장한다
- 결정: 저장 안 한 타이밍을 저장할 때 draft를 상태가 아니라 ref로 읽는다.
- 이유: .booth 저장 직전 blur로 막 커밋된 시각 입력은 아직 다시 렌더되기 전일 수 있다.
- 관련 코드: `useSongEdits.ts` `save`, `EditorScreen.tsx` `draftsRef`.

## onBlur 쓰기의 응답이 상태에 반영될 때까지 기다린 뒤 진행한다
- 결정: 떠나기 체인 시작(settle)과 .booth 저장 직전(`flushForProjectSave`)은 진행 중인 onBlur 쓰기(제목·가수·화면 설정)가 끝나고 그 응답이 곡 상태에 반영될 때까지 기다린다.
- 이유: 그래야 떠나기 확인이 바뀐 저장 상태(dirty)를 보고 묻는다.
- 관련 코드: `useSettingWrites.ts` `track`, `settle`, `unsavedWork.ts` `flushForProjectSave`.
