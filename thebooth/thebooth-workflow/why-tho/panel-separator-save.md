# 편집기 패널 크기 저장

## 끌지 않았거나 값이 그대로면 저장하지 않는다
- 결정: 경계를 끌지 않았거나, 끌거나 키보드로 조작했어도 최대·최소에 묶여 값이 그대로면 저장하지 않는다.
- 이유: 창에 맞춰 줄여 보이던 값이 저장값을 덮지 않게.
- 관련 코드: `app/src/renderer/src/features/editor/PanelSeparator.tsx` `PanelSeparator`.

## 창이 줄면 화면 값만 줄이고, 저장값 상한은 넉넉하게 둔다
- 결정: 창이 줄면 화면 값만 최대 안으로 줄이고 저장값은 그대로 둔다. 상세 트랙 저장값은 넉넉한 상한(`TIMELINE_STORED_MAX`)으로만 거른다.
- 이유: 창이 줄어 화면 값만 줄어든 저장값도 받아 두기 위해서다. 상한은 깨진 값을 거르는 용도다.
- 관련 코드: `useEditorLayout.ts`, `app/src/renderer/src/features/editor/panelLayout.ts` `parseLayout`.

## 상세 트랙 최대 높이는 모니터 최소 높이를 지키는 기준으로 정한다
- 결정: 상세 트랙을 뺀 나머지 높이에 상세 트랙 최소값을 넣어 모니터가 들어가는지(`monitorFits`) 보고, 사용자가 키울 수 있는 상세 트랙 최대도 같은 기준(모니터 최소 160px + 모니터 칸 여백 16px = `MONITOR_RESERVE`)으로 정한다.
- 이유: 모니터가 최소 높이를 지키게.
- 관련 코드: `panelLayout.ts` `timelineMax`, `MONITOR_RESERVE`, `useEditorLayout.ts`.

## 3px 미만 움직임은 끌기로 보지 않는다
- 결정: 포인터가 3px 미만 움직이면 끌기가 아니다.
- 이유: 손떨림.
- 관련 코드: `PanelSeparator.tsx` `DRAG_THRESHOLD_PX`.

## 저장소를 쓸 수 없으면 이번 실행에서만 유지한다
- 결정: 패널 크기를 저장소(localStorage)에 쓰다 예외가 나면 저장하지 않고 넘어간다.
- 이유: 원래 주석은 결정만 적었다("저장소를 쓸 수 없으면 이번 실행에서만 유지한다"). 예외가 나는 조건(차단·용량 초과)은 코드의 `외부 제약:` 주석에 있다.
- 실제 동작: 편집기 화면이 열려 있는 동안만 유지된다. 다른 곡을 열면 편집기가 다시 마운트되어 저장소의 예전 값을 읽는다.
- 관련 코드: `panelLayout.ts` `writeLayout`.
