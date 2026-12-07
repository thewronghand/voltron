# T3c r5 보고

r4에 이어서 작업했다. 커밋하지 않았다. 작업 전 워킹트리는 `/private/tmp/claude-501/s/607838152618/scratchpad/r5-before/`에 백업했다.

## 요약

- 1~6번을 했다. 7번 세 곳은 지시대로 그대로 두었다.
- hooks/ 밖 원시 useEffect·useLayoutEffect는 0개다.
- typecheck·test·lint·baseline 모두 EXIT=0이다.
  - lint는 이번에 0건이다. r4 때 있던 T3b 9곳은 지금 워킹트리에서 더 나오지 않는다. 나는 그 9곳을 고치지 않았다.

## 1. [HIGH] 건너뛰기 뒤 dirty가 다시 켜지지 않던 문제

HEAD에서는 자식 effect가 `[loaded, dirty, text, has_lyrics]`가 바뀔 때마다 dirty를 다시 알렸다. 부모가 false로 초기화해도 다음에 그중 하나가 바뀌면 다시 켜졌다. 이 동작에 맞췄다.

- **LyricsEditor**
  - 알림 비교 키에 text를 넣었다. 이제 `{ edited, empty }` 또는 text가 바뀌면 알린다.
  - `sameLyricsDraft(a, b)`를 export했다. 필드 비교로, 자식과 두 부모가 같이 쓴다.
- **MakeModal**
  - 건너뛰기(withoutLyrics)는 이제 자식이 보고한 값을 지우지 않는다. 대신 `lyricsClearedWith`에 그 시점의 `has_lyrics`를 적는다.
  - 렌더 중에 비교한다. `has_lyrics`가 적어 둔 값과 달라지면 초기화를 풀고(null), 그 렌더부터 자식이 마지막에 보고한 값으로 다시 판정한다.
  - 자식이 새로 알려도 초기화를 푼다.
  - `dirty = lyricsClearedWith === null && lyricsUnsaved(lyricsDraft, song.has_lyrics)`
  - setter는 필드가 같으면 이전 객체를 그대로 둔다(타이핑할 때마다 다시 그리지 않게).
  - 세 경우 모두 HEAD와 결과가 같다:
    - 저장된 가사를 지우고 건너뛰면 지운 응답으로 has_lyrics가 바뀌어 HEAD처럼 dirty가 다시 켜진다.
    - 저장된 가사가 없으면 다음 입력이 올 때까지 false로 남는다.
    - 그 뒤에 입력하면 다시 켜진다.
- **EditorScreen**
  - `onDraftChange`는 필드가 같으면 이전 값을 유지한다(useNotifiedState가 Object.is로 걸러 notify·렌더가 없다).

회귀 테스트는 makeFlow에 추가했다. 둘 다 실제 LyricsEditor를 HookHarness로 띄우고 Textarea onChange로 입력한다.

- "저장된 가사가 있는 곡에서 입력 후 건너뛰어 가사가 지워지면 떠나기 확인과 .booth 저장 안내가 남는다"
  - 흐름: has_lyrics true → '바꾼 가사' 입력 → 건너뛰기 → 확인 → 가사 지움 응답(has_lyrics false, onSaved가 current를 바꿈)
  - 확인: `guards.unsaved()` true, `guards.flush()`의 안내 문구, `guards.confirm()`에서 '만들기 닫기' 확인 창 열림
- "건너뛴 뒤 늦은 단계에서 실패해 설정으로 돌아와 다시 가사를 고치면 만들기 버튼이 켜진다"
  - 흐름: '가사' 입력 → 건너뛰기 → 진행 → 분리·음표 ready, detail 없는 failed → 설정 단계 → 다음
  - 확인: '만들기' disabled true → '가사 고침' 입력 → disabled false

되돌려서 빨간불 확인 (복원 후 makeFlow 54/54 통과):

- LyricsEditor 비교 키에서 text를 빼면 2번 테스트가 실패했다(1 failed).
- MakeModal 건너뛰기를 r4처럼 `setLyricsDraft(CLEAN_LYRICS_DRAFT)`로 바꾸면 1번 테스트가 실패했다(1 failed).
- LyricsEditor·MakeModal을 r4 파일(r5-before)로 되돌리면 두 테스트가 모두 실패했다(2 failed).

HEAD 구현으로도 돌려 봤다. HEAD LyricsEditor·MakeModal·TastePanel을 넣고 실행했다.

- 하네스 그대로: 2번이 737행(`disabled` true 기대)에서 실패했다.
  - 원인: 하네스 useState의 setter가 렌더마다 새 함수라, HEAD effect의 deps(onDirtyChange=setDirty)가 매번 바뀌어 다시 알린 것이다. 실제 React에서 setState는 안정 참조라 이 재알림은 하네스에서만 생긴다.
- 하네스 setter를 슬롯에 고정(실제 React처럼 안정 참조)해 다시 돌렸더니:
  - HEAD로 두 테스트 모두 통과(2 passed).
  - 지금 구현으로 makeFlow 54/54 통과.
  - 하네스는 원래대로 되돌렸다(r5-before와 cmp 동일).

## 2. [LOW] has_lyrics만 바뀔 때 체인에 알리기

- **MakeModal**
  - `useApplyEffect(() => registration.current?.changed(), [dirty])`로 HEAD처럼 dirty가 바뀐 커밋 뒤에 알린다.
  - 가드의 `unsaved`는 `guards.current.unsaved`(latest의 dirty)를 읽는다. lyricsDraftRef와 핸들러 안 changed()는 없앴다.
- **EditorScreen**
  - `useApplyEffect(notifyUnsaved, [notifyUnsaved, song.has_lyrics])`를 추가했다.
  - unsavedNow는 latest(레이아웃 단계에서 갱신)로 최신 has_lyrics를 본다.
- 두 effect가 알리는 대상은 leaveGuards 구독이다. App은 이를 useSyncExternalStore로 읽고 메인 프로세스 창 닫기 가로채기에 보낸다.
- 테스트 추가 (빼면 각각 실패 확인, 복원 후 통과):
  - makeFlow "곡의 저장된 가사 유무만 바뀌어도 저장 안 한 가사 여부를 체인에 알린다"
    - MakeModal effect deps를 `[lyricsDraft]`로 바꾸면 실패했다.
  - editorFlow "곡의 저장된 가사 유무만 바뀌어도 가사 편집의 반영 안 된 편집 여부를 체인에 알린다"
    - EditorScreen effect를 빼면 실패했다.
  - editorFlow의 mount가 `Song | (() => Song)`를 받게 했다(곡을 바꿔 다시 그리기 위해).

## 3. [MEDIUM] onLoopMoved 제거

- mixerEngine의 `onLoopMoved` 필드·호출·close 정리를 없앴다. mixerEngine은 HEAD와 diff가 없다.
- useMixer 엔진 effect의 `current.onLoopMoved = …`를 없앴다.
- mix 모드에서 반복 구간 밖으로 점프하면 재생 위치 표시는 다음 rAF 틱(약 1프레임)에 갱신된다. 원곡 모드와 같다.
- useApplyEffect 안에서 동기로 setState하는 경로는 없다(반복 구간 effect는 엔진 setLoop·audio.currentTime만 만진다).
- mixer 테스트 "반복 중 경계를 바꾸거나 다른 블록을 고르면 …": 블록을 {8,10}으로 바꾼 뒤 `await vi.advanceTimersByTimeAsync(16); await flush()`를 넣고 `latestPosition` 8을 확인한다. 단언 값은 그대로다.

## 4. [MEDIUM] adoptedGuideDb로 내부 ref를 맞추던 useApplyEffect 제거

- effect를 없앴다. 렌더 중 반영(seenGuideDb 비교 → adoptedGuideDb 상태·controls)은 그대로다.
- `guideSaved`·`guideDraft`를 읽는 저장 흐름의 시작점(setTrack의 가이드 음량, commitGuide)에서 `takeAdoptedGuideDb()`가 비교한다.
  - 아직 적용하지 않은 adoptedGuideDb가 있으면 그때 두 ref를 그 값으로 맞춘다. 적용한 객체는 appliedGuideDb ref로 기억한다.
- 고치는 중(dirty)에는 렌더가 새 값을 adopt하지 않는다. 그래서 타이머로 불린 commitGuide의 옛 클로저가 더 새 adopt를 덮을 일은 없다.
- 기존 테스트 "다른 곳에서 저장된 가이드 음량으로 슬라이더를 옮기면 이미 저장된 값이라 다시 저장하지 않는다"와 "…음량을 고치는 중에는 덮지 않는다"가 통과한다.

## 5. [MEDIUM] 저장 대기 외부 저장소 제거

- `createSaveStore`와 useSyncExternalStore 하나를 없앴다.
- 렌더에서 읽는 플래그(일반 useState, 같은 핸들러·같은 비동기 continuation에서 함께 바뀜):
  - `mixerBusy` (useState)
  - `guideSave = { dirty, saving }` (한 useState)
- 동기로 읽는 카운트: `mixerPending`(ref)는 HEAD와 같다.
- HEAD에서 guideDirty를 비동기 finally에서 동기로 읽던 곳(saveMixer finally)은 `setGuideSave((old) => !old.dirty && old.saving ? { ...old, saving: false } : old)`로 바꿨다. updater가 앞서 큐에 들어간 갱신까지 반영한 dirty를 본다.
- 저장 완료 시 렌더 수 (하네스 측정): 임시 측정 테스트로 updateSong 응답을 푼 뒤 하네스 렌더 횟수를 쟀다. 측정 파일은 지웠다.
  - 결과:
    - 가이드 음량 저장 완료: HEAD 1, r4 2, r5 2
    - 키 저장 완료: HEAD 1, r4 2, r5 2
  - 차이 원인:
    - r5의 2회는 응답으로 곡의 저장값이 바뀐 렌더에서 렌더 중 비교(seenGuideDb·seenMixer 갱신)가 같은 컴포넌트를 한 번 더 부르기 때문이다.
    - 실제 React에서 이것은 같은 커밋 안의 렌더 단계 재호출이다(커밋은 1회).
    - HEAD는 이 비교를 effect에서 하고, 같은 값 setState라 렌더가 없다.
    - r4의 저장소 갱신은 useSyncExternalStore라 별도 동기 레인 렌더가 될 수 있었다. r5에서는 그 경로가 없고, 모든 플래그가 onSaved와 같은 배치다.
  - 하네스는 커밋과 렌더 단계 재호출을 구분하지 못해 실제 React의 커밋 수는 재지 못했다. jsdom 같은 실 렌더러가 레포에 없다.
  - "HEAD보다 늘지 않게"를 컴포넌트 호출 수로 보면 아직 1회 많다. 렌더 중 비교 패턴을 유지하면서 이 1회를 없애는 방법은 찾지 못했다.
    - 응답 핸들러에서 seen을 미리 맞추면, 부모가 곡을 갱신하지 않는 경우(테스트 onSaved 무동작 등) 옛 값을 adopt해 HEAD와 결과가 달라진다.

## 6. [LOW] 새 설명 주석 제거

- useMixer:
  - 실패 저장소 설명 주석
  - loadedGuideKey 조건 주석("아래 가이드 effect가 트랙을 떼는 조건과 같다…")
  - guideRun 주석("가이드 effect의 한 번 실행을 가리키는 값…")
  - 저장 저장소 설명 주석(저장소와 함께 삭제)
- MakeModal: onFinished JSDoc.
- 남긴 것: HEAD에 있던 주석을 옮기거나 들여쓰기만 바꾼 것(MakeModal 가사 상태 주석, TastePanel 세 줄, useMixer의 내보내기 설정 반영 두 줄·가이드 키 주석·applyKey JSDoc 첫 줄), 그리고 외부 제약 설명.
- 파일별 주석 줄 수 (r5 전 → 후):
  - useMixer 30 → 26
  - MakeModal 25 → 24
  - 나머지(EditorScreen·LyricsEditor·mixerEngine·TastePanel)는 같다.
- 이번 라운드 새 코드에는 주석이 없다.
- baseline의 lineComments 300(r4 보고) → 310, blockCommentLines 701 → 737:
  - 이번 라운드에서 내 파일의 주석은 줄었다.
  - 증가분은 r4 이후 다른 라운드(T3b)가 바꾼 파일에서 나온 것으로 보인다(r5 전 baseline은 따로 재지 않았다).

## 7. 그대로 둔 것

- 엔진 생성 실패 저장소(effect에서 mark)
- MakeModal 숨김 시 useReleaseEffect 안 `taste.stop()`
- TastePanel의 signal을 abort 정리에만 쓰는 useAbortableEffect

## 시점·동작 변화 (보이는 결과는 HEAD와 같음)

- **mix 모드 반복 구간 점프**
  - 전(HEAD): 반복 구간 effect가 같은 커밋 뒤 위치를 바로 setPosition.
  - 후: 다음 rAF 틱(약 16ms)에 위치 표시 갱신. 소리(엔진 소스 재시작 위치)는 같다.
- **MakeModal 떠나기 체인 알림(changed)**
  - 시점:
    - r4: 핸들러 안.
    - r5: dirty가 바뀐 커밋 뒤.
    - HEAD: 자식 effect → 부모 setDirty → 다음 커밋 뒤.
  - r5는 HEAD보다 1커밋 이르다. App이 읽는 최종 값은 같다.
- **EditorScreen의 has_lyrics 변화 알림**
  - 전(HEAD): 자식 effect → setLyricsDirty → 다음 커밋 effect에서 changed.
  - 후: has_lyrics가 바뀐 커밋 뒤 바로 notifyUnsaved. 1커밋 이르다. 최종 값은 같다.
- **LyricsEditor 알림 횟수**
  - 텍스트가 바뀔 때마다 onDraftChange를 부른다(HEAD의 effect도 text 변화마다 불렀다).
  - 두 부모 모두 필드가 같으면 상태를 바꾸지 않는다.
- **가이드 음량 저장값 반영**
  - 전(HEAD): 커밋 뒤 effect에서 내부 ref를 맞춤.
  - 후: 다음 저장 흐름 진입(setTrack·commitGuide) 때 맞춤. 저장 요청 여부·보이는 값은 같다(기존 테스트 통과).
- **저장 완료 렌더**: 5번 측정 그대로. 하네스 기준 HEAD보다 컴포넌트 호출 1회 많다.

## 매 커밋 도는 effect 수 (재생 중, HEAD → r4 → r5)

- useMixer 1 → 1 → 1 (latest useLatestRef)
  - 없앤 것: 저장 상태 useSyncExternalStore 1개, adoptedGuideDb useApplyEffect 1개.
  - 남은 deps 기반 effect는 매 커밋 돌지 않는다.
- LyricsEditor 0 → 1 → 1 (notify latest)
- TastePanel 2 → 1 → 1 (이번 라운드 변경 없음)
- MakeModal: r4와 같다(useReleaseEffect 2·useLatestRef 1). 추가한 useApplyEffect([dirty])는 dirty가 바뀔 때만 돈다.
- EditorScreen: r4와 같다. 추가한 useApplyEffect([notifyUnsaved, song.has_lyrics])는 has_lyrics가 바뀔 때만 돈다.
- mixerEngine: effect 없음.
- editorCommitCost 테스트(재생 중 위치만 바뀌는 커밋의 effect 수)는 전체 테스트 안에서 통과했다.

## 검증 (app 폴더)

```
pnpm typecheck; echo EXIT                              → EXIT=0
pnpm test                                              → EXIT=0 (Test Files 78 passed, Tests 861 passed)
pnpm lint                                              → EXIT=0 (eslint . --max-warnings 0, 출력 없음)
node scripts/quality-baseline.mjs --detail             → EXIT=0
grep -rnE "\buse(Layout)?Effect\(" src/renderer/src | grep -v hooks/  → 결과 없음(EXIT=1)
```

baseline 요약:

```
effects: 12 (10 files)   ← 모두 hooks/
eslintDisable: 0 (0 files)
timers: 31 (16 files)
lineComments: 310 (51 files)
blockCommentLines: 737 (65 files)
bridgeAccess: 1 (1 files)
rendererTimers: 26
crossImports: 0
```

## 바꾼 파일 (r5, app/ 기준)

- src/renderer/src/features/songs/LyricsEditor.tsx (1: 비교 키, sameLyricsDraft)
- src/renderer/src/features/editor/MakeModal.tsx (1·2·6)
- src/renderer/src/features/editor/EditorScreen.tsx (1 필드 비교, 2 has_lyrics 알림)
- src/renderer/src/features/editor/useMixer.ts (3·4·5·6)
- src/renderer/src/features/editor/mixerEngine.ts (3, HEAD와 동일해짐)
- tests/makeFlow.test.tsx (+3건, mount의 onSaved를 바꿀 수 있게)
- tests/editorFlow.test.tsx (+1건, mount가 곡 함수를 받게)
- tests/mixer.test.tsx (1곳 16ms 대기 추가)
