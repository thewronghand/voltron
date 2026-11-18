# release-models — 작업이 끝나면 모델 메모리를 돌려주기

코드 레포 `feat/release-models`(`main` `44676e3` 기준). 사용자가 앱에서 처리 중 메모리가 17GB까지 오르는 것을 봤다(맥 24GB).

| 라운드 | 내용 | 실행 | 테스트 | 리뷰 |
|--------|------|------|--------|------|
| r0 | `devices.release_memory()`(gc + CUDA/MPS 캐시 비우기), 모델 단계 3개(`separate_audio`·`extract_notes`·`align_lyrics`)에 `_release_after` 데코레이터, 작업 루프 `_work`의 `finally`에서 해제(torch 로드된 경우만) | 관제 세션 직접 | pytest 544 | FAIL (major 1: 해제 중 예외가 `finally`에서 새어 원래 결과·오류를 덮고, 작업 루프에서는 작업자 스레드가 죽어 이후 작업이 영원히 대기. minor 2: 데코레이터 검사가 `__wrapped__` 이름만 봄, 취소 경로 미검증) |
| r1 | `release_memory` 본문을 `try/except Exception`으로 감싸 예외 종류 이름만 stderr에(메시지는 사용자 내용이 섞일 수 있어 안 남김). 회귀 테스트: 해제 실패에도 단계 결과·원래 오류 유지, 작업자 생존. 음높이·정렬 단계 실제 호출 검사, 취소 작업 검사 | 하위 세션 직접 | pytest 547 | FAIL (테스트 파일 `type: ignore` 위치가 밀려 mypy 2건) → `NoReturn`으로 정리 후 PASS |
| r2 | 게이트 전체 실행 중 기존 `test_sidecar_r3.py::test_completed_history_prunes_successful_jobs`가 한 번 실패 — 작업 101개를 5초 안에 끝내야 하는데 torch가 올라온 프로세스에서 작업마다 gc 27~40ms가 붙음(부하 있을 때만 실패, 단독 3회는 통과). 작업 단위 해제를 **실패·취소로 끝난 작업에만** 돌리게 바꿈(성공 작업은 단계마다 이미 비움). 테스트를 done/failed/cancelled/done 순서로 | 〃 | pytest 547 | FAIL (주석 줄 길이 E501) → 주석 나눔, `_release_after` docstring에 "모델을 올리는 단계는 반드시 감싼다" 전제 → **PASS** |

- 리뷰어는 `reviewer` 에이전트(구현 의도 미전달, diff만). 성공 작업에서 작업 단위 해제를 빼도 남는 경로가 있는지 확인 요청 → 모델 생성(`torch.load`·`stable_whisper.load_model`·`*_for`)은 세 단계 loader 안에만 있고, 모듈 전역 모델 캐시 없음, 단계 안 예외는 모두 다시 던져 failed/cancelled로 끝남 — 남는 경로 없음.
- 변이 확인(되돌리면 실패): ① 해제 예외 보호 제거 → 새 테스트 2개 실패 ② `job.status != "done"` 조건 제거 → 1개 실패 ③ `finally` 해제 제거 → 1개 실패 ④ `extract_notes` 데코레이터 제거 → 1개 실패. 복원하면 모두 통과.

## 왜 쌓였나 (관제 세션 계측)
- Whisper large-v3(약 6GB)가 작업마다 새로 올라오는데, 훅·클로저 순환 참조 때문에 변수를 놓아도 바로 수거되지 않았다. 분리 모델이 쓴 MPS 메모리 약 3GB도 캐시에 남았다. 해제 코드가 없었다.
- 실패·취소된 작업은 예외의 traceback이 단계 프레임(모델을 쥔 지역 변수)을 붙잡고 있어 단계 데코레이터의 `finally` 시점에는 비울 수 없다. `except` 블록이 끝나 예외가 지워진 뒤인 작업 루프 `finally`에서 비운다.

## 실측 (최종 코드, 2026-11-18)
같은 곡(사용자 음원·가사, 내용은 기록하지 않음), melband-roformer, 가이드 켬, 가사 영상, 매번 분리부터.

**계측 스크립트**(`scripts/measure2.py`, 한 프로세스에서 `pipeline.make` 두 번, phys_footprint = 활성 상태 보기 '메모리' 기준)

| | 1번째 최대 | 2번째 최대 | 끝난 뒤 잔류 | 프로세스 최대(`time -l`) |
|---|---|---|---|---|
| 수정 전(main, 관제 세션 계측) | 12.2GB | 18.0GB | 15.9GB | 19.3GB |
| r0(관제 세션 계측) | 9.5GB | 9.6GB | 1.2GB | 10.3GB |
| 최종(r2) | 9.5GB | 9.6GB | 1.2GB | 10.3GB |

최종 2번째 실행 단계별 최대: separate 4.2 / pitch 2.5 / align 9.6 / render 1.3GB. 정렬(Whisper) 단계가 최대치를 정하고, 단계 사이에는 1~2GB로 내려온다.

**실제 사이드카**(`scripts/sidecar_mem.py`, `thebooth serve`에 곡 2개를 넣고 차례로 만들기, 서버 프로세스 메모리. 임시 HOME에 모델만 링크해 실제 보관함·캐시는 안 건드림. 두 번째 곡은 메타데이터만 바꾼 사본이라 캐시 안 탐)

| | 1번째 최대 / 끝난 뒤 | 2번째 최대 / 끝난 뒤 |
|---|---|---|
| main | 12.3GB / 10.0GB | 18.0GB / 15.8GB |
| 최종(r2) | 9.3GB / 1.1GB | 9.6GB / 1.2GB |

## 출력 바이트 비교 (main vs 최종)
- 계측 스크립트 출력 6파일(MR 2·ASS 2·MP4 2): 수정 전 계측 출력과 바이트 동일.
- CLI(`scripts/clicmp.sh`, 실행마다 빈 캐시):
  - melband-roformer + 가이드(rmvpe) + 가사 영상: MP3·ASS·MP4·표준출력 동일.
  - htdemucs MR + 보컬: 그대로는 **main끼리도 다름** — Demucs `apply_model` 기본 `shifts=1`이 실행마다 무작위로 시간 이동을 준다(기존 동작). 차이 크기(`scripts/pcmdiff.py`)는 main↔main과 main↔브랜치가 같은 수준(RMS 약 6e-3, 신호 RMS 0.19). `random.seed(0)` 고정 후 main↔브랜치 MP3 2개·표준출력 바이트 동일.
- 게이트 8종 EXIT=0(ruff check·format, mypy, pytest 547·11 skip / 앱 typecheck·lint·test 258·build).

## 남은 것
- 가라오케 모델·RMVPE 단독·내보내기 작업 경로, Windows(CUDA·CPU)는 재지 않았다. CUDA 오류 컨텍스트에서 해제가 예외를 내는 경우는 단위 테스트로만 확인.
- 정렬 단계 최대 9.6GB 자체는 그대로다(Whisper large-v3 + 보컬). 더 줄이려면 정렬 모델 크기·정밀도를 건드려야 한다.
- 설치된 앱에 반영하려면 머지 후 앱을 다시 빌드·설치해야 한다.
