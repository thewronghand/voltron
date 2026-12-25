# why-tho — 설계 결정 이유

코드 정리 T5(주석 금지 린트 도입)에서 코드 주석으로 적혀 있던 제품·설계 결정의 이유를 주제별로 옮겨 둔 곳이다.
원래 주석은 커밋 `f0e0f0b`(chore/code-quality) 기준이고, 코드 위치는 파일·함수 이름으로 적는다(줄 번호 없음).
알려진 한계는 [`../planning/01-알려진-한계.md`](../planning/01-알려진-한계.md)에 따로 둔다.

| 파일 | 주제 |
|---|---|
| [app-menu.md](app-menu.md) | 앱 메뉴(Cmd/Ctrl+W, role 메뉴, 보기 메뉴) |
| [close-guard.md](close-guard.md) | 창 닫기·종료 가로채기(메인) |
| [leave-guards.md](leave-guards.md) | 편집기 떠나기 확인 체인(렌더러) |
| [folder-gate.md](folder-gate.md) | 시작 화면 폴더 정하기 단계 판정 |
| [app-drop-during-gate.md](app-drop-during-gate.md) | 판정 중 끌어다 놓은 음원 처리 |
| [app-open-flow.md](app-open-flow.md) | 열기 대기열·편집기 열기·새로 만들기·환경 설정 모달 |
| [legacy-migration.md](legacy-migration.md) | 이전 곡 옮기기 |
| [folder-write-check.md](folder-write-check.md) | 폴더 쓰기 확인(메인·사이드카) |
| [app-settings-folders.md](app-settings-folders.md) | 앱 설정 파일과 기본 폴더 |
| [runtime-variant.md](runtime-variant.md) | 실행 환경 선택·재구성 |
| [sidecar-lifecycle.md](sidecar-lifecycle.md) | 사이드카 종료·정리, 설치 관찰 |
| [uv-runtime-env.md](uv-runtime-env.md) | uv 실행 환경(환경 변수) |
| [failure-handling.md](failure-handling.md) | 실패를 삼키거나 거부로 처리하는 곳 |
| [project-save.md](project-save.md) | .booth 저장·저장 상태·창 제목 |
| [editor-inputs.md](editor-inputs.md) | 편집기 입력란 반영·실패 |
| [make-modal.md](make-modal.md) | 만들기 모달 |
| [modal-layout.md](modal-layout.md) | 모달 푸터·본문 배치 |
| [make-modal-ruby-step.md](make-modal-ruby-step.md) | 루비 확인 단계·루비 미리보기·사용법 애니메이션 |
| [model-install.md](model-install.md) | 모델 받기(환경 설정·만들기 드롭다운) |
| [job-stream.md](job-stream.md) | 작업 진행 연결 |
| [a11y-announcements.md](a11y-announcements.md) | 스크린 리더 알림 범위 |
| [panel-separator-save.md](panel-separator-save.md) | 편집기 패널 크기 저장 |
| [window-fit.md](window-fit.md) | 작은 창(준비·폴더) 높이를 내용에 맞추기 |
| [taste-panel.md](taste-panel.md) | 맛보기(만들기 전 20초 미리 듣기) |
| [mixer-key.md](mixer-key.md) | 믹서·키·가이드 |
| [editor-playback.md](editor-playback.md) | 탐색 바·모니터 |
| [vocal-note-bars.md](vocal-note-bars.md) | 음절 줄의 음정 막대 |
| [editor-layout.md](editor-layout.md) | 편집기 화면 배치(모니터를 열지 정하는 높이 재기·설정 서랍과 창의 키보드) |
| [timeline-edit.md](timeline-edit.md) | 타임라인 글자 시각 편집·음절 줄 확대·블록 묶음·클립·겹침·선택 뒤 초점 |
| [timeline-subtitle-parity.md](timeline-subtitle-parity.md) | 타임라인 배치 검사 ↔ 자막 배치(Python) 불변식 |
| [export-modal.md](export-modal.md) | 내보내기 모달 |
| [pitch-bars.md](pitch-bars.md) | 영상 음정 막대(ASS 그리기·옵션 위치·계기판 모양)와 박스 색(배경에 맞추기) |
| [note-cleanup.md](note-cleanup.md) | 보컬 음표 정리(음 고르기·조성·조율·옥타브) |
| [note-edit.md](note-edit.md) | 음정 편집(고친 음표 저장·화면 자리·실행 취소) |
| [external-url.md](external-url.md) | 외부 주소 열기 |
| [running-close-toast.md](running-close-toast.md) | 진행 중 작업 창 닫기 경고 토스트 |
| [action-toast.md](action-toast.md) | 액션 토스트 주인 관리·초기화 확인·닫기 경고 버튼 |
| [theme-start-screen.md](theme-start-screen.md) | 테마 색(남색)·시작 화면 배너·버튼·최근 목록 행 |
| [native-ui-ban.md](native-ui-ban.md) | 네이티브 조작부·`title` 툴팁 금지와 `@thewrong/ui`만 쓰는 이유 |
| [in-app-update.md](in-app-update.md) | 앱 내 업데이트(직접 교체·종료 순서·번들 삭제) |
| [dot-visualizer.md](dot-visualizer.md) | 도트 비주얼라이저 그림체와 TUI 도트 로고 |
| [error-reporting.md](error-reporting.md) | 오류 기록·동의·Sentry로 보내는 항목 |
| [size-limits.md](size-limits.md) | 파일·함수 크기 한도와 상한을 낮추기만 하는 이유 |
