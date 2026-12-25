# 진행 중 작업 창 닫기 경고 토스트

## 경고 토스트는 띄운 주인만 닫는다
- 결정: 지금 떠 있는 경고 토스트의 주인(owner)을 기록하고, 닫기는 그 주인만 한다. 주인 관리는 알림·확인 토스트와 함께 `ownedToast.ts`로 옮겼다 — [action-toast.md](action-toast.md).
- 이유: 다른 호출부의 토스트를 닫지 않게.
- 관련 코드: `app/src/renderer/src/components/runningCloseToast.ts` `warnCloseWhileRunning`, `app/src/renderer/src/components/ownedToast.ts` `dismissOwnedToast`.

## 작업이 끝나거나 화면이 사라지면 그 화면의 토스트를 닫는다
- 결정: active가 false가 되거나 화면이 사라지면 그 화면이 띄운 경고 토스트를 닫는다. 만들기·가사 저장이 끝나면(또는 모달이 사라지면) 닫기 경고 토스트도 닫는다.
- 이유: 끝난 작업의 취소·닫기 콜백이 나중에 불리지 않게.
- 관련 코드: `runningCloseToast.ts` `useRunningCloseToast`, `app/src/renderer/src/features/editor/MakeModal.tsx`, `app/src/renderer/src/features/editor/useLyricsDraft.ts`.
