# 편집기 떠나기 확인 체인 (렌더러)

시작 화면 돌아가기·메뉴 새로 만들기·열기·닫기·창 닫기가 모두 이 체인을 거친다.

## ask(묻기)와 onLeave(떠날 때 할 일)를 나눈다
- 결정: ask는 등록 순서대로 떠나도 되는지 묻기만 하고, 하나라도 승인하지 않으면 거기서 멈춘다. 재생 멈춤·만들기 취소 같은 부수효과는 모두 승인했을 때만 onLeave에서 한다.
- 이유: 뒤 확인이 취소하면 앞에서 한 부수효과를 되돌릴 수 없다.
- 관련 코드: `app/src/renderer/src/features/editor/leaveGuards.ts`, `useEditorDialogs.ts`의 `confirmLeave`, `useEditorLinks.ts`의 `onLeave`, `MakeModal`의 떠나기 확인, `RunningMakeGuard`(만들기 취소).

## .booth 저장 확인은 체인 맨 끝(last)에 둔다
- 결정: 실제 저장이 따르는 프로젝트 저장 확인은 등록하지 않고 confirm(last)로 넘겨, 앞의 확인(저장 안 한 타이밍·가사)이 모두 승인한 뒤에만 묻고 저장한다.
- 이유: 저장한 뒤 뒤 확인이 취소하는 일이 없게.
- 관련 코드: `leaveGuards.ts`, `app/src/renderer/src/features/shell/useLeaveFlow.ts` `confirmProject`.

## 먼저 입력란을 반영(settle)하고, 실패하면 막는다
- 결정: 체인을 시작할 때 포커스 중인 입력란을 blur해 커밋을 일으키고, 그 쓰기와 응답이 화면 상태에 반영될 때까지 기다린 뒤 묻는다. 반영에 실패하면(빈 제목·서버 오류·잘못 입력한 시각) blocked로 막는다.
- 이유: 입력란을 먼저 반영해야 그 편집으로 생긴 저장 안 된 변경(dirty)을 마지막 저장 확인이 보고 묻는다. 반영하지 못한 채 떠나면 그 입력값이 사라진다.
- 관련 코드: `leaveGuards.ts`(settle), `unsavedWork.ts`의 진행 중 쓰기 대기, `useInputDrafts.ts` `invalidInputs`.

## 마지막 단계의 "저장"은 타이밍·가사를 반영하지 않는다
- 결정: 떠나기 확인의 "저장"은 메뉴 저장과 달리 체인 flush를 하지 않고 작업 공간 그대로 저장한다. 진행 중인 입력란 쓰기(제목·가수·화면 설정)는 끝날 때까지 기다린다.
- 이유: 이 단계에 왔다는 것은 앞의 확인에서 저장 안 한 타이밍·가사를 "버리고 이동/닫기"로 승인했다는 뜻이다.
- 관련 코드: `useLeaveFlow.ts` `confirmProject`(`handle.save({ prepare: leaveGuards.settle })`).

## 사용자 취소(false)와 막힘(blocked)을 구분하고, 막힘은 묻기 전에 모두 먼저 본다
- 결정: 확인 결과는 true / false(사용자가 취소) / blocked(이유를 안내하고 머묾). 체인은 settle 뒤, 어떤 가드에게도 묻기 전에 모든 가드의 사전 점검(`blocked()`)을 먼저 돌리고, 하나라도 막히면 아무것도 묻지 않고 그 이유로 막는다. 다른 확인 창이 이미 떠 있으면 안내 없이 막는다(빈 blocked). 저장·제출·요청 중인 가드는 이유 문구로 막는다. 각 가드의 ask도 같은 점검을 다시 한다(체인 밖에서 직접 부를 때).
- 이유: 창 닫기에서 false면 메인 대기를 바로 비우고, blocked면 대기를 남겨 다음 닫기가 네이티브 강제 닫기 확인으로 가야 한다. 다른 확인 창이 떠 있으면 그 창이 화면에 보인다. 앞 가드가 먼저 물으면 확인 창이 다른 확인 창 위에 겹쳐 뜨고, 사용자가 답한 뒤에야 뒤 가드가 막혀 그 답이 버려진다.
- 관련 코드: `leaveGuards.ts`(`blocked`), `useEditorDialogs.ts`·`MakeModal`의 `leaveBlocked`, `useLeaveFlow.ts` `confirm`·`holdClose`. 체인 맨 끝(last)의 프로젝트 저장 중 막힘도 confirm의 세 번째 인자(`lastBlocked`, `useLeaveFlow.ts` `projectBlocked`)로 같은 사전 점검 때 먼저 본다(다른 이름으로 저장 대화상자 포함). `confirmProject`도 같은 판정을 다시 한다.

## 반영 안 된 입력도 창 닫기를 가로채지만 창 제목 •는 바꾸지 않는다
- 결정: unsaved에는 입력란에 타이핑만 하고 아직 blur 커밋하지 않은 값도 포함한다. 만들기가 도는 중(`RunningMakeGuard`)도 unsaved로 알린다. 즉 가드의 unsaved는 "저장 안 한 변경이 있다"보다 넓게 "창 닫기를 가로채 렌더러가 물어야 한다"는 뜻으로 쓴다(이름은 IPC `ProjectWindowState.unsaved`와 맞춤). 창 닫기 가로채기는 dirty || unsaved, 창 제목 •·대표 파일은 dirty만 따른다.
- 이유: 프로젝트가 저장된 상태여도 창 닫기를 가로채야 체인이 settle → 저장 확인으로 이어져 입력이 사라지지 않는다. 만들기도 같다: 저장된 .booth로 만들기를 돌리는 중 창을 닫으면 "만들기가 중단돼요" 확인 없이 종료됐다.
- 관련 코드: `EditorScreen`(unsaved 알림), `RunningMakeGuard`, `useWindowState.ts`의 프로젝트 창 상태, `app/src/shared/ipc.ts` `ProjectWindowState.unsaved`, `app/src/main/projectFile.ts` `windowTitle`·`closeGuardDirty`.

## 만들기 진행 중 확인은 편집기가, 저장 안 한 가사 확인은 만들기 모달이 묻는다
- 결정: 곡에 만들기 작업이 돌고 있으면(`song.job.kind === 'make'`이고 작업 스트림이 그 작업의 끝을 아직 알리지 않음) 만들기 모달이 열려 있든 닫혀 있든 `RunningMakeGuard`가 진행 중 안내를 묻는다. 이동이면 "이동"(작업은 계속) / "만들기 취소하고 이동", 창 닫기·종료면 만들기가 중단된다고 알리고 "닫기"만 둔다. 취소 요청은 모든 확인이 승인한 뒤 onLeave에서, 물을 때의 작업 id가 아직 돌고 있을 때만 그 id로 보낸다. 묻는 동안 만들기가 끝나면(또는 다른 작업으로 바뀌면) 확인 창을 닫고 떠나지 않는다(false). `RunningMakeGuard`는 편집기 내용(`EditorContent`)의 첫 자식이라 체인에 가장 먼저 등록돼, 편집기의 타이밍·가사 확인과 만들기 모달의 가사 확인보다 먼저 묻는다. 단 막힘은 묻기 전에 모든 가드에서 먼저 보므로(위 "막힘은 묻기 전에 모두 먼저 본다"), 편집기의 다른 확인 창이 떠 있거나 저장 중이거나 만들기 모달이 제출·요청 중이거나 자기 확인 창이 떠 있으면 진행 중 안내 없이 막힌다. 만들기 모달은 그 밖에는 저장 안 한 가사만 묻는다. 모달의 [닫기]는 체인을 거치지 않고, 만들기가 도는 중이면 닫기 경고 토스트로 묻는다.
- 이유: 2026-12-08부터 첫 만들기 모달도 닫을 수 있어서, 진행 중 안내를 모달에 두면 모달을 닫은 채 시작 화면으로 가거나 창을 닫을 때 확인 없이 떠난다. 한 곳에서만 물어 모달이 열려 있어도 두 번 묻지 않는다. 창 닫기·종료면 앱이 끝나 만들기가 중단되므로 그렇게 알리고 버튼도 "닫기"로 말한다. 작업 id를 고정하는 것은, 묻는 사이 만들기가 끝나면 그 순간의 작업(영상이면 자동으로 시작된 미리보기 작업)을 취소하거나 끝난 작업에 취소를 보내 409가 나지 않게 하려는 것이다.
- 관련 코드: `app/src/renderer/src/features/editor/RunningMakeGuard.tsx`, `EditorContainer.tsx`, `MakeModal.tsx`.

## 떠나기 확인 중에는 메뉴 저장을 무시한다
- 결정: 떠나기 확인이 진행 중이면 메뉴 저장·다른 이름으로 저장을 무시한다.
- 이유: 확인 창의 "저장"과 겹쳐 그쪽이 조용히 실패하지 않게.
- 관련 코드: `useLeaveFlow.ts` `saveProject`.

## 환경 설정 모달이 떠 있으면 닫고 편집기를 보인 뒤 묻는다
- 결정: 떠나기 확인 전에 환경 설정 모달을 닫고 편집기를 보인다. 취소하면 모달을 다시 연다.
- 이유: 그래야 확인 창이 보인다.
- 관련 코드: `useLeaveFlow.ts` `leaveThen`.
