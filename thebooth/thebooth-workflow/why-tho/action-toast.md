# 액션 토스트(알림·확인·진행 중 닫기 경고)

`@thewrong/ui`의 액션 토스트는 한 번에 하나만 뜬다(새로 띄우면 앞의 것을 덮는다). 앱의 세 호출부(알림 `showNotice`, 확인 `useConfirmToast`, 진행 중 닫기 경고 `useRunningCloseToast`)가 같은 자리를 나눠 쓴다.

## 모든 액션 토스트는 주인을 기록하고, 닫기는 주인만 한다
- 결정: 띄울 때마다 주인(symbol)을 `ownedToast.ts`의 `activeOwner`에 기록하고, `dismissOwnedToast(owner)`는 지금 주인이 자기일 때만 닫는다. 버튼을 누르면 주인을 비운다. 알림도 같은 경로(`showOwnedToast`)로 띄운다.
- 이유: 화면이 사라지거나 기준 값이 바뀔 때 "내 토스트를 닫는" 정리가 남의 토스트를 닫으면 안 된다. 알림이 주인 기록 없이 뜨면, 그 알림이 덮어쓴 확인 토스트의 주인이 그대로 남아 있다가 정리 때 알림을 닫아 버린다(리뷰에서 찾은 버그, 테스트 `confirmToast.test.tsx`).
- 한계: Esc·바깥 클릭으로 닫히면 라이브러리가 `onClick`을 부르지 않아 주인이 남는다. 그 뒤 다른 토스트가 뜨면 주인이 바뀌므로 정리가 남의 토스트를 닫지는 않는다.
- 관련 코드: `app/src/renderer/src/components/ownedToast.ts`, `notice.ts`, `confirmToast.ts`, `runningCloseToast.ts`.

## 초기화 확인은 액션 토스트로 묻는다
- 결정: 편집기 [초기화]는 바로 되돌리지 않고 액션 토스트(취소 / 초기화)로 확인한다. 수정이 바뀌거나 편집기가 숨으면 그 확인을 닫고(`useConfirmToast(visible ? drafts : null)`), 확인을 눌렀을 때 저장·요청이 진행 중이면 무시한다.
- 이유: 사용자 요청("클릭 시 액션토스트로 컨펌받기"). 수정이 바뀐 뒤의 확인은 질문의 블록 수와 실제가 달라지므로 닫는다.
- 포커스: `@thewrong/ui` 0.17.0부터 토스트가 열리면 첫 버튼(취소)이 포커스를 받고, 닫으면 돌아온다.
- 관련 코드: `app/src/renderer/src/features/editor/useEditorDialogs.ts` `discard`.

## 진행 중 닫기 경고의 버튼은 계속 보기 / 닫기 / 버리기
- 결정: 순서는 계속 보기 / 닫기(작업은 계속) / 버리기(작업 취소하고 닫기, 위험 색). 버리기의 접근성 이름은 "버리기(만들기 취소하고 닫기)"처럼 무엇을 버리는지 밝힌다.
- 이유: 토스트가 열리면 첫 버튼이 포커스를 받으므로(`@thewrong/ui` 0.17.0), 바로 Enter를 눌러도 창이 닫히지 않게 계속 보기를 앞에 둔다. 문구는 사용자 요청. 화면에 보이는 '버리기'만으로는 작업 취소라는 뜻이 스크린 리더에 전해지지 않는다.
- 관련 코드: `runningCloseToast.ts` `warnCloseWhileRunning`. 작업이 끝나거나 화면이 사라질 때 닫는 규칙은 [running-close-toast.md](running-close-toast.md).
