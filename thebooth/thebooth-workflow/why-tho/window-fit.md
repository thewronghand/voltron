# 작은 창 높이를 내용에 맞추기 (setup·folders 배치)

준비 창(실행 환경 준비·처리 엔진 오류, 배치 `setup`)과 첫 실행의 저장 폴더 정하기(배치 `folders`)는 460 폭에 높이를 내용에 맞춘다. 2026-12-08 사용자 지적("좌우 하단여백", "펼쳐도 기네")에서 나왔다.

## 높이는 렌더러가 재서 main이 창에 맞춘다
- 결정: 렌더러 `WindowFit`(ref 콜백)이 내용 높이를 ResizeObserver로 재 `window:fit`(배치, CSS 높이)으로 보내고, main `WindowLayoutController.fit`이 배치별로 기억했다가 그 배치가 보일 때 창 높이로 쓴다. 보이는 동안 높이가 바뀌면 위쪽은 그대로 두고 높이만 바꾼다(작업 영역 아래로 나가면 올린다). 최소 200, 최대 760(작업 영역보다 크면 작업 영역)이고, 넘치면 화면 안에서 스크롤한다.
- 이유: Electron `enablePreferredSizeMode`는 선호 폭 기준 높이라 줄바꿈이 있는 내용에서 현재 폭의 높이와 어긋날 수 있다. 배치별로 기억하는 것은 숨은 창·다른 배치가 보이는 동안 받은 높이를 그 배치로 바꿀 때 쓰기 위해서다.
- 관련 코드: `app/src/renderer/src/components/WindowFit.tsx`, `app/src/renderer/src/lib/windowFit.ts`, `app/src/main/windowLayout.ts` `fit`·`heightFor`, `app/src/main/ipc/windowIpc.ts` `window:fit`.

## 배치를 바꿀 때는 높이를 먼저 보낸다
- 결정: `syncWindowLayout`은 작은 창 배치면 지금 내용 높이를 `window:fit`으로 먼저 보내고 `window:layout`을 보낸다.
- 이유: ResizeObserver 알림은 다음 렌더링 단계에 오고 배치 알림(passive effect)이 먼저 갈 수 있다. 그러면 기본 높이로 창을 띄운 뒤 다시 줄어드는 게 보인다. 같은 렌더러의 invoke는 순서대로 처리되므로 먼저 보낸 높이를 apply가 쓴다.

## 단위: CSS px × 페이지 배율 = DIP
- 결정: main은 받은 CSS 높이에 `webContents.getZoomFactor()`를 곱한다. 렌더러는 window resize도 듣고, 같은 높이·같은 devicePixelRatio면 다시 보내지 않는다.
- 이유: 보기 메뉴 확대·축소는 앱 전체(같은 webContents)에 걸려 작은 창에도 적용된다. 배율만 바뀌면 CSS 높이는 그대로라 ResizeObserver가 안 불린다. 창 크기 변경 애니메이션의 resize는 키가 같아 다시 보내지 않으므로 고리가 생기지 않는다.

## 제목 표시줄 두께는 크기 조절 가능 여부를 바꾼 뒤 잰다
- 결정: `apply`는 setResizable·setMaximizable·setFullScreenable을 먼저 하고 `getBounds - getContentBounds`로 프레임 두께를 잰다. 높이에는 1px(`ROUNDING_SLACK`)을 더한다.
- 이유: Windows는 크기 조절 가능 여부에 따라 프레임 두께가 달라진다. 배율 125%·150%에서는 DIP↔물리 픽셀 반올림으로 내용 영역이 1px 미만 줄어 스크롤바가 생기고, 스크롤바 폭 때문에 줄바꿈이 바뀌어 높이가 오가는 고리가 생길 수 있다.

## 첫 실행에서 폴더를 읽는 동안은 창을 그대로 둔다
- 결정: App은 폴더 판정이 한 번이라도 false(정해짐·읽기 실패)였는지(`foldersDecided`)를 기억한다. 작은 창을 이미 띄운 뒤 폴더를 읽는 중이면, 모를 때는 'splash'(main이 무시해 지금 창 유지), 알 때(편집 화면에서 돌아옴)는 바로 'start'다.
- 이유: 첫 실행은 준비 창(460) → 폴더 읽는 중 → 폴더 창(460)인데, 읽는 동안 'start'면 880으로 커졌다 다시 작아진다.
- 관련 코드: `app/src/renderer/src/features/prepare/appView.ts` `windowLayoutOf`, `useProjectOpening.ts` `changeFolderGate`.

## 처리 엔진 오류 기록은 늘 펼친다
- 결정: 오류 기록(stderr 끝 12줄)은 접고 펴기 없이 보이고, 화면 읽기 알림(role="alert")에는 제목·메시지만 넣는다.
- 이유: 사용자 결정("접고 펼 필요 없을듯"). 12줄 traceback을 알림으로 통째로 읽히지 않게.

## 알려진 한계
- 준비 창에서 환경 설정을 열었다 닫으면(880 → 460) 880 폭에서 잰 높이로 먼저 맞춘 뒤 460 폭 줄바꿈으로 한 번 더 맞춘다(macOS 애니메이션 두 번).
