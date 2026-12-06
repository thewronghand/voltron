# T3 r7 실행 보고 (executor)

작업 위치: thebooth-code-8, feat/editor-steps. HEAD 58f27a3에서 움직이지 않았고 커밋하지 않음. 하위 에이전트는 쓰지 않음.

## 변경 파일
- app/src/renderer/src/lib/modelsContext.tsx: `refresh()`가 `RefreshResult = 'ok' | 'failed' | 'stale'`을 돌려줌. 더 새 읽기에 밀린 요청은 같은 연결의 가장 새 읽기 결과를 따름
- app/src/renderer/src/features/prepare/useModelInstalls.tsx: 새 결과 타입을 씀('stale'이면 판정하지 않음), 74행 주석을 실제 동작에 맞춤, 빠른 두 번 클릭을 ref로 막음
- app/src/renderer/src/features/prepare/ModelRow.tsx: 같은 job_id가 돌아오면 `useJobRestart`로 연결을 다시 엶, 404 옛 작업 정리, ref 가드, 새 결과 타입
- app/src/renderer/src/features/prepare/ModelSettings.tsx, SettingsModal.tsx: `onForget`(forgetPullJob)을 넘김
- app/src/renderer/src/features/editor/TastePanel.tsx: 주석만 바꿈(실측 결과). 동작은 바뀌지 않음
- 테스트: modelsContext(2건 추가, listModels 목을 테스트가 끝내게 바꿈), makeFlow(2건 추가, refresh 목 타입), settingsModal(3건 추가, `@/hooks/useJobs` 목·onForget), tastePanel(1건 갱신), editorContainerFlow(목 값만), uiRender.test.ts·fixtures/uiRender.tsx(실제 렌더 측정 2개 추가)

## 처리
### MEDIUM
1. **밀린 읽기와 실패 구분**: `refresh()`는 요청마다 번호를 매기고 가장 최근 읽기(번호·연결 key·Promise)를 ref에 둠. 끝났을 때 더 새 요청이 있으면 결과를 버리지 않고 그 새 읽기의 Promise를 돌려줌. 체인이므로 새 읽기도 밀렸으면 더 새 것을 따라감. 같은 연결의 새 읽기 없이 번호만 올라간 경우(처리 엔진 다시 연결·언마운트)에만 'stale'.
   - 호출처: useModelInstalls는 'ok'이면 설치 확인, 'failed'이면 "목록을 다시 읽지 못해…" 안내, 'stale'이면 판정하지 않음(다시 연결하면 받기 작업 표도 비워짐). ModelRow는 `result === 'ok'`일 때만 검증 revision을 -1로 둠(전과 같은 기준). ModelSettings "다시 불러오기"와 ModelRow 삭제 뒤 읽기는 결과를 쓰지 않아 그대로.
   - 테스트: modelsContext '더 새 읽기에 밀린 목록 읽기는…'(앞 읽기가 먼저 성공해도 뒤 읽기를 기다려 'ok', 뒤 읽기가 실패하면 앞 읽기도 'failed'), '이어 받을 새 읽기 없이 버려진 읽기…'(다시 연결 → 'stale'), makeFlow '목록 다시 읽기가 버려졌으면(stale)…'(경고·완료 낭독 없음).
2. **ModelRow 같은 id 재구독**: `pull()`에서 받은 job_id로 `restart(jobId)`(r6의 `useJobRestart` → `restartJobStream`, 오류로 끝난 연결만 다시 엶)를 부른 뒤 `onJob`. 같은 id면 `refreshedJob`도 비움. 만들기 창과 같은 흐름.
   - 테스트: settingsModal '진행 연결이 끊긴 뒤 설치를 다시 눌러 같은 작업 id가 돌아와도…'(연결 오류 줄 → 설치 → restart 1회 → 오류 줄 사라지고 회전 표시 → 60% → done 뒤 목록 다시 읽기 1회).
3. **TastePanel pause/error 순서 실측**: 결과는 **pause가 먼저 오지 않음**. 그래서 요청 표시를 푸는 시점은 옮기지 않음.
   - 방법: uiRender(실제 Electron 45 / Chromium 렌더, macOS arm64)에 실제 `TastePanel`을 그리고, vite 미들웨어로 48kHz WAV를 앞 3초만 보낸 채 연결을 열어 둠. 원곡 ▶를 눌러 `playing` 뒤 `/taste-break`로 열린 소켓을 끊고 이후 범위 요청에는 500을 답함. `window.Audio`를 감싸 이벤트마다 이름·paused·error.code를 기록함.
   - 실측 순서(3개 창 폭 모두 같음): `loadedmetadata(paused=true)` → `play(false)` → `waiting(false)` → `playing(false)` → `error(paused=false, code=2 MEDIA_ERR_NETWORK)`. error 뒤에도 pause 이벤트는 없었음. 경고 "원곡을 재생하지 못했습니다."가 뜸.
   - 별도 실험(scratchpad, 같은 Electron): 범위 요청에서 연결만 끊으면(500 없이) error 없이 `waiting`·`stalled`만 나고 30초 동안 재시도함. 버퍼가 작으면(약 200KB 미만) 메타데이터 전에 code 4로 실패함. 메타데이터 전 실패는 기존 ▶ 끄기 경로.
   - 가짜 audio 테스트: tastePanel '메타데이터를 읽은 뒤의 원곡 오류는…'에서 오류 전에 `paused = true`로 두던 것을 지움(실측처럼 paused=false 그대로 error). 그 경로에서 pause()가 불리지 않음도 확인. uiRender에 순서 단언(`playing` 뒤 error 전에 pause 없음, error는 paused=false·code 2, 경고 보임)을 넣음.

### LOW
4. **74행 주석**: 디바운스는 하지 않고 주석을 실제 동작에 맞춤. "같은 렌더에 끝난 작업만 한 번 읽음. 다른 렌더에 끝난 작업은 따로 읽지만 앞 읽기가 밀리면 뒤 읽기 결과를 따르므로 확인 결과가 어긋나지 않음". 1번 수정이 판정 정확성을 맡으므로 디바운스는 요청 수만 줄여 줌. 필요하면 따로 하면 됨.
5. **설정 화면 404 정리**: 처리함. ModelRow가 이 줄에서 진행 중 스냅샷을 본 작업이나 이 줄에서 시작한 작업을 `watched`에 둠. 본 적 없는 작업이 `JOB_NOT_FOUND_MESSAGE` 오류면 `onForget(model.id, jobId)`로 표에서 지움(forgetPullJob은 칸이 아직 그 작업일 때만 지움, r6). 지켜본 작업의 404는 지우지 않고 오류 줄을 그대로 보임(만들기 창과 같은 기준). 테스트: settingsModal '처리 엔진에 기록이 없는(404) 옛 작업은…'.
6. **+ 빠른 두 번 클릭**: useModelInstalls(`pulling` Set ref)와 ModelRow(`pulling` boolean ref) 모두 요청이 끝날 때까지 다시 부르지 않음. 테스트: makeFlow·settingsModal 각 1건(렌더 전에 같은 핸들러를 두 번 부르면 pullModel 1회).
7. **실제 React StrictMode로 useJobs**: uiRender에 넣음(테스트 환경에 jsdom이 없어 실제 Electron 렌더로 함). 처리 엔진 연결이 준비된 뒤 처음 마운트하는 `<StrictMode>` 컴포넌트가 `useJobs`를 씀. vite 미들웨어가 `/jobs/{id}/events`에 running 상태 하나를 보내고 연결을 열어 둠. `window.EventSource`를 감싸 작업별로 열기·닫기 수를 셈.
   - 결과: ['a'] → 열린 연결 a=1. ['a','b'] → a=1, b=1이고 a는 다시 열리지 않음. ['b'] → a=0, b=1. 언마운트 → 0, 0. 화면 상태는 단계마다 running으로 이어짐.
   - 열기 횟수는 a=2, b=1. StrictMode 개발용 이중 효과(마운트 → 정리 → 마운트) 때문에 첫 마운트에서 a를 한 번 닫았다 다시 엶. 개발 빌드에만 있는 React 동작이고, 남는 연결은 하나뿐. 이 값도 단언에 고정함.

## 동작 변경 (발생 조건 → before / after)
- 만들기 창에서 받기가 done으로 끝났는데, 그 직후 목록 읽기가 다른 읽기(환경 설정 줄의 읽기, 다른 렌더에서 끝난 작업의 읽기 등)에 밀리면: before는 읽기가 성공했어도 빨간 상자에 "○○: 받기는 끝났지만 모델 목록을 다시 읽지 못해 설치를 확인하지 못했습니다."가 뜨고 + 가 다시 나옴 → after는 밀어낸 읽기의 결과를 따름. 성공했고 설치됐으면 "○○ 설치를 마쳤어요" 낭독, 실패면 위 안내.
- 만들기 창에서 done 뒤 목록을 읽는 중에 처리 엔진에 다시 연결되면: before는 위 "다시 읽지 못해" 안내가 뜸 → after는 아무 안내도 없음(다시 연결하면 받기 작업 표가 비워져 그 항목은 + 상태로 돌아감).
- 환경 설정에서 받는 중 진행 연결이 끊겨 줄에 빨간 연결 오류가 보일 때 설치(+)를 다시 누르면(서버는 아직 받는 중인 같은 작업을 돌려줌): before는 오류 줄과 + 가 그대로 남아 진행·완료가 반영되지 않음 → after는 오류 줄이 사라지고 회전 표시 → 진행률 → 완료 뒤 목록 다시 읽기로 이어짐. 같은 작업을 만들기 창이 보고 있으면 거기도 다시 연결됨(스트림 공유).
- 환경 설정을 열었을 때 표에 처리 엔진 기록이 없는(404) 옛 받기 작업이 있으면(이 줄에서 진행 중인 모습을 본 적 없는 작업): before는 그 줄에 "작업 기록을 찾을 수 없습니다." 빨간 줄이 계속 남음(설치된 모델이면 재설치·삭제 버튼 아래에) → after는 표에서 지워져 빨간 줄 없이 평소 상태(설치됨이면 재설치·삭제, 미설치면 +)로 보임. 진행을 지켜본 작업이 404가 되면 전처럼 오류 줄을 보임.
- 만들기 창 + 나 환경 설정 설치(+)를 다시 그려지기 전에 두 번 누르면: before는 받기 요청이 두 번 감(서버가 같은 작업을 돌려줘 작업은 하나) → after는 요청 한 번.
- 환경 설정 줄에서 done 뒤 읽기가 밀린 경우: 판정 경로만 바뀜. 밀어낸 읽기가 성공하면 revision도 올라가므로 화면에 보이는 차이는 없음.
- TastePanel·useJobs: 동작 변경 없음(주석·테스트만).

## 변이 (되돌린 뒤 해당 테스트 → 모두 EXIT 1, 원복 확인)
- M1a `follow()`가 늘 'stale' → modelsContext 1건 실패
- M1b follow의 연결 key 검사 제거 → modelsContext 1건 실패
- M1c useModelInstalls의 'stale' 판정 생략 제거('failed'처럼 처리) → makeFlow 1건 실패
- M2 ModelRow `restart(result.job_id)` 제거 → settingsModal 1건 실패
- M5a ModelRow 404 `onForget` 제거 → settingsModal 1건 실패
- M5b ModelRow `watched` 검사 제거 → settingsModal 1건 실패
- M6a 만들기 창 ref 가드 제거 → makeFlow 1건 실패
- M6b ModelRow ref 가드 제거 → settingsModal 1건 실패
- M3 TastePanel 재생 중 오류 경고 끔 → tastePanel 2건 + uiRender 1건 실패
- M7 useJobs 언마운트 정리에서 `held.current = null` 제거(StrictMode 재마운트 때 구독이 살아나지 않음) → uiRender 실패
- 변이 스크립트는 파일을 정확히 원래 내용으로 되돌렸고 `grep`으로 변이 흔적이 없음을 확인함. 최종 게이트는 원복 뒤 상태에서 돌림.

## 빈틈
- 실제 모델 다운로드와 실제 사이드카에서 연결 오류 → 재시도는 하지 않음. ModelRow 재구독은 useJob·useJobRestart 목으로만 확인함. 실제 restartJobStream은 r6 jobStream 테스트(가짜 EventSource)가 맡음.
- pause/error 순서는 macOS arm64 + Electron 45에서 네트워크 오류(code 2)로만 잼. 디코드 오류(code 3)는 WAV로 만들 수 없어 재지 않았고, Windows는 재지 않음. 연결만 끊는 경우 Chromium은 error 없이 재시도·stalled만 내므로 그때는 경고도 뜨지 않음(r6와 같음).
- StrictMode 측정은 실제 jobStream·EventSource를 쓰지만 서버는 vite 미들웨어의 가짜 SSE임.
- 디바운스는 하지 않음(4번). 다른 렌더에 끝난 작업마다 목록 읽기 요청은 여전히 따로 감.
- 'stale'일 때 만들기 창 항목은 "확인 중"으로 남음. 다시 연결하면 표가 비워져 사라지는 것을 전제로 함. 다시 연결 없이 'stale'이 나는 경우는 Provider 언마운트뿐.
- 실제 앱 화면은 직접 보지 않음. uiRender(실제 Electron 렌더) 측정으로 대신함.

## 게이트 (thebooth-code-8, 최종 상태)
- npm run typecheck EXIT=0 / npm run lint EXIT=0 / npm test EXIT=0 (73 files, 802 tests, uiRender 포함)
- uv run pytest -q EXIT=0 (814 passed, 11 skipped) / uv run ruff check EXIT=0 / uv run mypy src EXIT=0
- 게이트 뒤: ~/Library/Logs/thebooth/align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD 58f27a3)
