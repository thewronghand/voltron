# 창 닫기·종료 가로채기 (메인)

## 처음에는 렌더러에 묻고, 답을 기다리는 중에 다시 닫으면 메인이 네이티브 확인을 띄운다
- 결정: dirty(또는 편집기에 반영 안 된 편집)면 닫기·종료를 막고 렌더러에 close-request를 보낸다(ask-renderer). 그 답을 기다리는 중에 닫기·종료가 다시 오면 렌더러를 거치지 않고 메인이 네이티브 확인 창을 띄운다(ask-native). 기다리는 이유와 다르면 종료(quit)로 올린다(닫기 대기 중 종료 요청 → 종료).
- 이유: 렌더러가 멈췄어도 앱을 끌 수 있어야 한다.
- 관련 코드: `app/src/main/closeGuard.ts` `CloseGuard`, `app/src/main/closeFlow.ts` `CloseFlow.intercept`, `confirmNatively`.

## 네이티브 창에서 "닫기"를 고르면 그사이 대기가 비워졌어도 닫는다
- 결정: 네이티브 확인 창이 떠 있는 동안 렌더러가 막힘이 풀려 cancel로 대기를 비워도, 그 창에서 "닫기"를 고르면 창을 띄운 이유(fallback)대로 진행한다.
- 이유: 사용자가 강제 닫기를 골랐다.
- 관련 코드: `CloseGuard.proceed`(fallback), `CloseFlow.confirmNatively`.

## 렌더러가 막혔으면(blocked) 대기를 남긴다
- 결정: 사용자가 확인 창에서 취소하면 렌더러가 바로 cancel한다. 저장 중 등으로 막혔거나 다른 확인이 진행 중이면 막힘이 풀릴 때까지 대기(pending)를 남겨 두고, 그동안 다시 닫으면 ask-native(강제 닫기 확인)가 된다. 막힘이 풀리면 렌더러가 cancel해 다음 닫기는 다시 ask-renderer가 된다.
- 이유: 렌더러 쪽 막힘(사이드카 요청이 멈춤 등)이 풀리지 않아도 끌 수 있게.
- 관련 코드: `CloseGuard`, `app/src/renderer/src/features/shell/useLeaveFlow.ts` `holdClose`(폴링 구조는 T5 보고서의 후속 후보).

## setDirty(false)는 대기를 지우지 않는다
- 결정: pending은 proceed·cancel·intercept에서만 바뀐다.
- 이유: 저장 완료로 dirty:false가 proceed보다 먼저 와도 "저장 후 닫기"가 동작해야 한다.
- 관련 코드: `CloseGuard.setDirty`, `app/src/shared/ipc.ts` close-request 설명.

## 이전 곡 옮기는 중(busy)이면 dirty보다 먼저 메인이 바로 묻는다
- 결정: busy면 렌더러를 거치지 않고 메인이 "옮기는 중" 네이티브 확인 창을 띄운다(기본 취소). 창 표시(제목·•)와는 무관하다.
- 이유: 닫으면 남은 곡은 옮겨지지 않는다고 알리고 고르게 한다. 닫으면 생기는 일은 `planning/01-알려진-한계.md` 1번.
- 관련 코드: `CloseGuard`(ask-busy), `app/src/main/closeFlow.ts` `confirmWhileMigrating`, 렌더러 `setMigrating`.

## 렌더러가 다시 읽히거나 죽으면 가로채기 상태를 비운다
- 결정: reset으로 dirty·busy·pending을 모두 비우고 준비 신호를 다시 기다린다.
- 이유: 렌더러 상태(편집 내용·확인 창)가 사라졌다.
- 관련 코드: `CloseGuard.reset`, `app/src/main/createWindow.ts` `watchWindow`.

## 메뉴 닫기도 같은 'close' 이벤트를 거친다
- 결정: 열린 프로젝트가 없을 때 Cmd/Ctrl+W의 창 닫기는 창 닫기 버튼과 같은 'close' 이벤트를 거친다.
- 이유: 저장 안 된 변경 가드가 그대로 적용되게.
- 관련 코드: `app/src/main/ipc/windowIpc.ts` `registerWindowIpc`(창 닫기 IPC), `app/src/shared/ipc.ts`.

## 막힘이 풀렸는지는 대기를 남긴 동안에만 짧게 확인한다
- 결정: 렌더러는 창 닫기가 막혀(blocked) 메인 대기를 남긴 동안에만 막힘이 풀렸는지 짧은 간격으로 확인하고, 풀리면 cancelClose로 대기를 비운다. 막힘이 아닌 이유(입력란 저장 실패·예외 안내)로 막혔으면 첫 확인에서 바로 비운다.
- 이유: 막힘 원인이 여러 화면의 ref에 흩어져 있어, 끝나는 지점마다 알리는 대신 이렇게 한다.
- 관련 코드: `app/src/renderer/src/features/shell/useLeaveFlow.ts` `holdClose`, `HELD_CLOSE_POLL_MS`. 폴링 구조는 T5 r2 보고서의 후속 후보(C).
