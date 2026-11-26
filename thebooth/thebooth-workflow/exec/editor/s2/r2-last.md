요청한 14개 항목을 반영했습니다. 최종 8개 게이트의 EXIT는 모두 0입니다. 브랜치는 `feat/editor-monitor`로 유지했고 커밋하지 않았습니다.

**1. 이번 라운드 변경 파일**

- [Monitor.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/Monitor.tsx) — 캔버스 수명주기, ASS 응답 순서, 영상 정리와 무대 크기를 수정했습니다. 1차 신규 파일입니다.
- [EditorScreen.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/editor/EditorScreen.tsx) — 분리된 proxy 기록과 취소 후 재진입 동작을 연결했습니다.
- [SongDetail.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/SongDetail.tsx) — 타이밍 재조회 키와 proxy·마지막 작업 표시를 분리했습니다.
- [api.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/lib/api.ts) — `last_proxy_job` 타입을 추가했습니다.
- [jobs.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/jobs.py) — 만들기의 사본 단계 취소를 완료 경고로 처리합니다.
- [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py) — 만들기 본체와 사본 단계의 취소 경계를 명시했습니다.
- [server.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/server.py) — proxy 취소 후 작업 접수와 마지막 작업 기록 분리를 구현했습니다.
- [fonts.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/fonts.py) — 키별 오래된 캐시 정리와 특정 fontTools 경고 처리를 추가했습니다. 1차 신규 파일입니다.
- [preview_video.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/preview_video.py) — 사본 교체의 `PermissionError` 재시도를 추가했습니다. 1차 신규 파일입니다.
- [test_editor_monitor.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_monitor.py) — 삭제 거부 문구를 확인합니다. 1차 신규 파일입니다.
- [test_editor_monitor_round2.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_editor_monitor_round2.py) — **새 파일**; 작업 취소 순서, 기록 보존, 캐시·교체 재시도를 검사합니다.
- [monitorFlow.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorFlow.test.tsx) — ASS 응답, 영상 정리, 오류·접근성 회귀 검사를 추가했습니다. 1차 신규 파일입니다.
- [songDetailLifecycle.test.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/songDetailLifecycle.test.tsx) — proxy 완료 시 draft·선택·마지막 내보내기 보존을 확인합니다.
- [editorDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/editorDom.test.ts) — 큰 창의 모니터와 타임라인 높이 검사를 추가했습니다.
- [editorDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.mjs) — 큰 창 측정을 실행합니다.
- [editorDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/editorDom.tsx) — 무대 선택자를 갱신하고 큰 창 측정을 제공합니다.
- [monitorCanvasDom.test.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/monitorCanvasDom.test.ts) — **새 파일**; 실제 DOM에서 캔버스 교체를 검사합니다.
- [jassubMock.ts](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/jassubMock.ts) — **새 파일**; `destroy()`의 캔버스 제거를 재현합니다.
- [monitorCanvasDom.html](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/monitorCanvasDom.html) — **새 파일**; 캔버스 DOM 시험 페이지입니다.
- [monitorCanvasDom.mjs](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/monitorCanvasDom.mjs) — **새 파일**; 격리된 Electron 시험을 실행합니다.
- [monitorCanvasDom.tsx](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/monitorCanvasDom.tsx) — **새 파일**; 생성 실패·정렬 해제·API 교체를 재현합니다.

1차 작업과 메인이 추가한 `jobStream.ts`·회귀 테스트 변경은 유지했습니다. 기존 `test_proxy_job_edits_freshness_range_and_command`의 “proxy 중 만들기 409” 기대값은 이번 지시의 202 접수 정책으로 바뀌어 제거했고, 새 작업 취소 테스트로 대체했습니다.

**2. 항목별 동작과 테스트**

1. 생성 실패나 API 교체 후 React가 관리하는 캔버스가 사라지던 경로를 래퍼 div와 매번 새 캔버스로 바꿨습니다. 테스트: `실패·정렬 해제·API 교체에서 React 래퍼와 새 캔버스를 유지한다`.
2. proxy 완료 전후에 타이밍 재조회 키를 유지하므로 draft와 선택이 남습니다. 테스트: `proxy 완료는 마지막 내보내기를 보존하고 편집 중 타이밍을 다시 조회하지 않는다`.
3. 요청 번호를 전송 시 부여해 연속 끌기 중 중간 응답도 반영하고, 늦은 옛 응답은 무시합니다. 테스트: `연속 드래그 중 완료된 요청을 반영하고 늦은 옛 응답은 무시한다`.
4. 만들기·내보내기 요청은 같은 곡의 proxy를 취소하고 202로 접수합니다. 삭제는 proxy 중 409와 이유를 표시합니다. 테스트: `test_queued_proxy_is_cancelled_before_make_or_export`, `test_running_proxy_cleans_up_before_new_make`.
5. `last_job`에는 만들기·내보내기만 두고 proxy는 `last_proxy_job`으로 분리했습니다. 테스트: `test_proxy_does_not_replace_last_export_result` 및 2번 테스트.
6. 만들기 본체 완료 후 사본 단계의 취소는 `done`과 경고로 남깁니다. 사본 단계 전 취소는 기존대로 `cancelled`입니다. 테스트: `test_cancel_make_during_proxy_returns_done_with_warning`, `test_cancel_make_before_proxy_still_cancels`.
7. 영상이 탐색 중이면 재동기화 seek를 건너뜁니다. 테스트: `ASS를 받은 뒤 생성하고, draft 변경과 오류·재생 시계를 처리한다`.
8. 영상 요소를 떠날 때 `src`를 제거하고 `load()`를 호출합니다. 테스트: 7번과 같은 테스트.
9. 첫 배치 오류는 이전 미리보기를 언급하지 않고, 렌더 오류 후에는 다음 성공 요청에서 새 캔버스를 시도합니다. 테스트: `첫 배치 오류는 이전 미리보기를 언급하지 않고 정렬 해제 뒤 옛 ASS를 버린다`, `렌더 오류 뒤 성공한 요청은 새 캔버스 시도를 만들고 준비 후 오류를 지운다`.
10. 정렬이 해제되면 이전 ASS를 비워 재정렬 직후 옛 자막이 생성되지 않게 했습니다. 테스트: 9번의 첫 번째 테스트.
11. 무대를 `role="region"`, 이름 `영상 미리보기`로 바꾸고 재시도 버튼의 대상을 명시했습니다. 테스트: `모니터는 접근 가능한 영역이며 사본 재시도 버튼의 대상을 명시한다`.
12. 새 면을 캐시할 때 같은 키의 옛 파일을 정리하고 지정된 굵기 경고만 억제합니다. 테스트: `test_font_cache_removes_old_faces_and_filters_only_bold_warning`.
13. 사본 교체의 권한 오류를 재시도하고 소진 시 작업 실패로 남깁니다. 테스트: `test_proxy_replace_retries_then_reports_permission_error`, `test_proxy_replace_exhaustion_fails_job`.
14. 337.5px 상한을 제거해 큰 창에서 남는 공간에 맞춥니다. 타임라인은 기존 `20vh`, 최대 220px 상세 높이 규칙을 유지합니다. 테스트: `Electron에서 좁은 창의 배치와 실제 포인터 끌기를 확인한다`.

작업 kind·stage 검증 경로도 검색했습니다. 메인이 수정한 `jobStream.ts` 외에 proxy를 빠뜨린 별도 화이트리스트는 발견하지 못했습니다. 메인의 `미리보기 영상 사본(proxy) 작업 이벤트도 진행 상황으로 읽는다` 테스트를 유지했습니다.

**3. 작업 처리 판단**

실행 중 proxy 취소 후 HTTP 응답은 정리를 기다리지 않고 새 작업을 대기열에 넣습니다. 단일 FIFO 작업자가 이전 proxy의 종료와 정리를 끝낸 뒤 새 작업을 실행합니다. ffmpeg 종료 요청은 최대 3초 기다린 뒤 강제 종료하며, 전체 proxy 정리에 별도의 고정 시간 제한은 두지 않았습니다. 곡 삭제는 열린 파일 이동을 피하기 위해 proxy 중 409를 유지했습니다.

**4. 확인하지 못한 점**

Windows에서 열린 미디어 파일의 실제 교체와 글꼴 경로·이름은 확인하지 못했습니다. 교체 재시도는 `os.replace` 목으로 확인했습니다. 실제 Electron 앱을 직접 열어 JASSUB와 내보내기 프레임을 픽셀 단위로 비교하지는 않았으며, Electron DOM 테스트에서는 JASSUB를 목으로 사용했습니다.

**5. 게이트**

| 게이트 | EXIT | 관측 결과 |
|---|---:|---|
| `uv run pytest -q` | 0 | 586개 통과, 11개 건너뜀, 경고 1개 |
| `uv run ruff check .` | 0 | |
| `uv run ruff format --check .` | 0 | 75개 파일 |
| `uv run mypy` | 0 | 70개 소스 파일 |
| `pnpm test` | 0 | 349개 통과 |
| `pnpm typecheck` | 0 | |
| `pnpm lint` | 0 | |
| `pnpm build` | 0 | |

Python 게이트는 쓰기 가능한 임시 `uv` 캐시를 사용했습니다. 앱 테스트는 임시 프로필의 Electron을 사용해 샌드박스 밖에서 실행했습니다.

빌드 산출물의 워커·WASM 파일은 다음과 같습니다.

- `worker-CzVeLTAQ.js` — 195,022 bytes
- `jassub-worker-BPhm1RQR.js` — 74,616 bytes
- `jassub-worker-DPXfgwJZ.wasm` — 2,112,242 bytes
- `jassub-worker-modern-BvByyWR2.wasm` — 2,192,146 bytes