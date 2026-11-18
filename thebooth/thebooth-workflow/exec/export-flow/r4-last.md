r4 항목을 반영했고, 여덟 게이트는 모두 `EXIT=0`으로 끝났습니다. 다만 **7항의 “표시된 값을 항상 그대로 저장” 조건에는 공간이 물리적으로 부족한 예외가 남습니다.** 이 경우 화면에 안내하고 저장을 거부합니다. 커밋은 하지 않았습니다.

1. **타이밍 저장 검증:** [timing.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/src/thebooth/timing.py:239)에서 파일을 쓰기 전에 기존 글자 수정과 새 span을 합쳐 내보내기와 같은 자막 배치를 검증합니다. 충돌하면 HTTP 400을 반환하고 기존 파일을 유지합니다.  
   제시된 예에서 글자만 `[11.2, 11.3]`으로 저장하려 하면 기존 표시 범위의 시작이 11.60초라 국소 검사에서 막혔습니다. 반면 **span과 글자 수정을 다른 순서로 섞으면 글자 저장도 전체 배치를 깨뜨릴 수 있음**을 재현했고, 같은 전체 검증으로 막았습니다.

2. **기록 링크:** `path=None`을 그대로 저장하고, 곡 상세에서 이전 `alignment_issues`나 작업 기록의 경로로 대체하지 않습니다.

3. **렌더러 타입:** 자막 인자를 `Path | None`으로 통일하고 `cast`를 제거했습니다. 관련 테스트의 렌더러 타입도 맞췄습니다.

4. **기록 정리:** 파일별 정리 오류를 건너뛰고, 정리 중 오류가 나더라도 이미 작성한 기록의 경로를 반환합니다.

5. **무음 이웃:** 실패 블록을 제외한 뒤 무음 직전·직후의 확인 권장 줄을 고릅니다.

6. **숨긴 모달:** [ExportModal](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app/src/renderer/src/features/songs/ExportModal.tsx:42)의 편집기를 숨긴 위치에 계속 마운트해 입력과 모달 단계를 유지합니다. 실제 Electron 화면에서 숨김과 복귀 후 같은 입력 요소와 내용이 유지되는 것을 확인했습니다.

7. **짧은 자동 글자:** 표시용 글자는 20ms 이상으로 펼치고, 가능하면 뒤 자막을 침범하지 않도록 앞쪽 공간을 사용합니다. 수정하지 않은 자동 정렬의 ASS 출력은 그대로입니다.  
   0초 직후에 글자가 밀집해 두 칸 뒤 줄의 끝까지 `글자 수 × 20ms` 공간이 없는 경우에는 두 조건을 동시에 만족할 수 없습니다. 이때 표시값의 **국소 길이 검사는 통과하지만 전체 자막 검사는 거부**합니다. 화면의 `save_issue`로 “이 줄을 저장할 공간이 부족합니다. 앞뒤 줄의 위치를 먼저 조정해 주세요.”를 표시하며, 이웃 줄을 옮긴 후 저장되는 것도 확인했습니다.

8. **오디오 재생:** 블록 미리 듣기 버튼으로 시작한 재생만 블록 끝에서 멈춥니다. 사용자가 오디오 컨트롤에서 위치를 옮기면 범위 제한을 해제합니다.

회귀 검사는 [test_timing_editor.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_timing_editor.py:94), [test_alignment_flow.py](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_alignment_flow.py:320), 앱의 `timingFlow`, `songDetailLifecycle`, `confirmationScreens`, `uiRender` 테스트에 추가했습니다. 기존 ffmpeg 인자·ASS 골든·CLI 출력 기대값은 변경하지 않았습니다.

| 게이트 | EXIT |
|---|---:|
| `uv run ruff check .` | 0 |
| `uv run ruff format --check .` | 0 |
| `uv run mypy` | 0 |
| `uv run pytest -q` | 0 |
| `pnpm typecheck` | 0 |
| `pnpm lint` | 0 |
| `pnpm test` | 0 |
| `pnpm build` | 0 |

Python 테스트는 539개 실행, 11개 건너뜀, 기존 PyTorch 경고 1건이었고 앱 테스트는 248개 실행됐습니다.