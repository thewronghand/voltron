r5 지적 세 항목을 반영했습니다. 지정된 게이트 여덟 개는 모두 **EXIT=0**으로 끝났습니다.

1. **미저장 타이밍 보호** — [TimingEditor](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/TimingEditor.tsx:25)의 글자 경계와 줄 위치 입력 상태를 [LyricsEditor](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/LyricsEditor.tsx:72)를 거쳐 [ExportModal](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx:65)에 전달합니다. 닫기 버튼·Esc·X에서 다음 문구로 확인합니다.

   > 저장하지 않은 가사나 타이밍이 있습니다. 닫을까요?

   가사 없이 내보내는 경우에도 요청 전에 같은 확인을 표시하며, 취소하면 요청하지 않습니다. 타이밍 편집 중 이전 단계나 다른 블록으로 이동할 때도 미저장 내용을 버리기 전에 확인합니다. 줄 위치 패널이 열린 동안 다시 열기 버튼은 비활성화해 입력이 초기화되지 않게 했습니다.

2. **캐시 재사용과 기록 링크** — [library.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/library.py:1568)에서 공유 정렬 캐시를 재사용하면 해당 정렬 결과를 성공으로 기록하고 이전 로그 링크를 지웁니다. 이전 로그 파일 자체는 유지합니다.

3. **내보내기 폼** — [ExportForm](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportForm.tsx:15)의 내부 대체 상태를 제거하고 모달이 전달하는 값과 변경 함수를 사용하도록 정리했습니다. 모달 제목과 중복되던 폼 제목과 설명도 제거했습니다.

추가·수정한 테스트는 다음을 확인합니다.

- [정렬 흐름 테스트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_alignment_flow.py:1055): 다른 가사의 이전 기록이 있는 상태에서 캐시를 재사용하면 링크만 사라지는지 확인.
- [타이밍 흐름](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/timingFlow.test.tsx:67), [가사 편집기](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/lyricsEditorLifecycle.test.tsx:72), [내보내기 흐름](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/exportFlow.test.tsx:164): 미저장 상태 전달과 저장 후 해제, 닫기·이동·내보내기 확인 및 취소를 확인.
- [실제 화면 테스트 픽스처](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/uiRender.tsx:190): Electron에서 글자와 줄 위치를 수정한 뒤 X·Esc 확인, 가사 없이 내보내기 취소와 입력 유지를 확인.
- 내보내기 폼 관련 테스트를 제어형 입력에 맞게 수정하고 [테스트 보조 컴포넌트](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/tests/fixtures/exportFormHarness.tsx:1)를 추가했습니다.

| 게이트 | 결과 |
|---|---:|
| `uv run ruff check .` | EXIT=0 |
| `uv run ruff format --check .` | EXIT=0 |
| `uv run mypy` | EXIT=0 |
| `uv run pytest -q` | EXIT=0 |
| `pnpm typecheck` | EXIT=0 |
| `pnpm lint` | EXIT=0 |
| `pnpm test` | EXIT=0 |
| `pnpm build` | EXIT=0 |

Python 테스트는 540개 실행, 11개 건너뜀, PyTorch 경고 1건이었고 앱 테스트는 258개 실행됐습니다. 기존 제한으로, 타이밍을 저장할 공간이 지나치게 부족한 블록은 앞뒤 줄을 먼저 옮겨야 합니다. 커밋은 하지 않았습니다.