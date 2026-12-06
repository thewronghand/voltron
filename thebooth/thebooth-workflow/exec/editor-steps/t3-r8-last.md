# T3 r8 실행 보고 (executor)

작업 위치: thebooth-code-8, feat/editor-steps. HEAD 9c5ab47에서 움직이지 않았고 커밋하지 않음. 하위 에이전트는 쓰지 않음.

## 변경 파일
- app/src/renderer/src/features/editor/MakeModal.tsx: 가라오케 모드 체크박스, ⓘ 툴팁(KARAOKE_HINT, karaokeHintId, hidden 설명), previousModel 상태, `karaoke` 상수, 쓰지 않게 된 import(Checkbox·Tooltip·Info·useId·CHECKBOX_CLASS_NAME)를 지움. 분리 모델 드롭다운은 `disabled={!models}`(모델 목록 로딩만 봄). "필요한 모델" 안내에 + 경로 문구를 붙임(5번)
- app/src/renderer/src/features/songs/songLogic.ts: `previousRegularModel` 제거
- app/src/renderer/src/features/songs/LyricsEditor.tsx: 주석에서 "(만들기 모달 가라오케 아이콘과 같은 방식)"을 뺌
- app/src/renderer/src/lib/modelsContext.tsx: refresh 첫머리에 옛 key 가드 추가, RefreshResult 주석 갱신
- app/src/renderer/src/features/prepare/ModelRow.tsx, useModelInstalls.tsx: watched 정책 주석만 추가
- README.md: 모델 표의 karaoke 특징 "**가라오케 모드**" → "**가라오케 모델**"
- 테스트: makeFlow(가라오케 툴팁 테스트를 3건으로 바꿈), songs(previousRegularModel 테스트 제거), tastePanel(1건 추가, 주석 정정), modelsContext(2건 추가), settingsModal(3건 추가: it.each 2건 + ok 1건), uiRender.test.ts·fixtures/uiRender.tsx(가라오케 툴팁 측정 제거)

## 처리
1. **체크박스·툴팁·previousModel 제거**: 위와 같음. 드롭다운은 어떤 모델을 골라도 잠기지 않음.
2. **karaoke는 드롭다운의 일반 항목**: 원래 `separators`(purpose=vocal-separation) 목록에 들어 있었으므로 따로 넣지 않음. 설명은 MODEL_SUMMARIES 그대로("리드 보컬만 빼는 가라오케 모델. 코러스/화음이 많은 곡에 적합"). 미설치면 `installs.decorate`가 다른 모델처럼 `(미설치)`·disabled·+ 설치 action을 붙임. r5에서 남은 "가라오케 모드에선 + 불가" 빈틈은 이것으로 없어짐.
3. **songLogic.ts `previousRegularModel`**: 앱 코드에서는 쓰는 곳이 없었고(grep 결과 songLogic.ts 정의와 tests/songs.test.ts뿐), MakeModal은 자체 previousModel 상태를 썼음. 체크박스 전용 로직이라 함수와 테스트를 함께 지움.
4. **저장된 modelId가 karaoke인 경우**: `initialSetup(song)`이 `make_settings.model_id`를 그대로 폼에 넣고, karaoke는 separators에 있으므로 "(목록 확인 중)" 임시 항목도 붙지 않음. @thewrong/ui Select는 선택값 라벨을 `options.find(value 일치)`로 찾고 disabled 여부를 보지 않음(node_modules/@thewrong/ui/dist/components/select/Select.esm.js 26행). 그래서 미설치(disabled) 항목이어도 선택된 채로 라벨이 보임. 테스트: makeFlow '저장된 설정이 가라오케 모델이면…'(설치됨: 값 karaoke·드롭다운 켜짐·안내 없음 / 미설치: 값 karaoke·드롭다운 켜짐·항목 라벨 "(미설치)"·disabled·+ action 있음·[다음] 꺼짐).
5. **가라오케 모드를 전제로 한 문구**:
   - 만들기 창 "필요한 모델: … [환경 설정]": r1 보고상 이 안내가 뜨는 경우는 가라오케 체크(미설치)뿐이었고 드롭다운이 잠겨 있어 환경 설정만 가리켰음. 이제 저장된 설정의 모델이 미설치일 때 뜨며, 드롭다운의 + 로 받을 수 있음. 그래서 빠진 모델이 모두 목록에 있고 지원되는 모델이면 문구 뒤에 ". 드롭다운 항목의 + 로도 받을 수 있어요."를 붙임. 미지원·목록에 없는 모델이 섞이면 전처럼 환경 설정만 안내함. [환경 설정] 링크는 그대로.
   - `'필요한 모델을 환경 설정에서 받아 주세요.'`(saveSettings)는 그대로 둠. 빠진 모델이 있으면 [다음]이 꺼져 있어 실제로는 가사 정렬 모델(whisper-large-v3) 미설치 때만 뜨고, 그 모델은 드롭다운에 없음.
   - LyricsEditor 주석, README 모델 표 문구를 정리함. docs/windows-results.md 106행의 "가라오케 모드" 체크박스 언급은 당시 피드백 기록이라 손대지 않음.
6. **남은-지적 T3 r7 4건**:
   - [MEDIUM] tastePanel sourceRequested 분기: 새 테스트 '▶를 눌러 재생을 요청한 직후 아직 멈춘 상태(paused=true)에서 난 원곡 오류도 경고한다'(play()를 끝나지 않는 Promise로 두어 paused=true 그대로 error → 경고). 앞 테스트 주석은 "재생 중이면(paused=false) 알린다. 재생을 요청했지만 아직 paused=true인 경로는 다음 테스트"로 바꿈.
   - [LOW] refresh 옛 key 가드: `if (latestKey.current !== key) return Promise.resolve('stale')`. 읽기 요청도 보내지 않고 번호도 올리지 않음. latestKey 갱신 효과가 refresh 효과보다 먼저 선언돼 있어, 다시 연결 직후 새 refresh의 첫 읽기는 막히지 않음. 테스트: modelsContext '다시 연결 전에 만든 옛 refresh가 늦게 불려도…'(stale, 새 listModels 요청 없음, 새 연결의 진행 중 읽기 결과가 목록에 반영).
   - [LOW] ModelRow watched 정책: 지금 동작을 유지하고 문서화함. ModelRow·useModelInstalls 주석에 "지켜본 작업은 화면(인스턴스)마다 따로 센다. 만들기 창에서 지켜본 작업이 404가 되면 만들기 창은 오류를 한 번 보이고(안내는 그 창 상태에 남음), 설정 줄은 본 적이 없으니 표에서 지운다. 표에서 빠져도 만들기 창의 안내·+ 상태는 그대로라 공유하지 않는다"를 적음. 근거: useModelInstalls는 404를 처리할 때 handled에 넣고 setError로 안내를 상태에 남기며, 표에서 빠지거나 state.error가 있으면 phase가 idle이라 + 가 나옴. 그래서 설정 화면이 지워도 만들기 창의 표시는 바뀌지 않음.
   - [LOW] 테스트 2건: settingsModal `it.each(['failed','stale'])` '받기가 끝난 뒤 목록 다시 읽기가 %s면 설치(+) 대신 회전 표시를 두고, 목록이 실제로 갱신되면(revision 증가) +를 준다'와 대조용 'ok인데 여전히 미설치면 바로 +' 1건. modelsContext 'Provider가 언마운트되면 진행 중이던 읽기는 stale로 끝난다'.

## 동작 변경 (발생 조건 → before / after)
- 만들기 창 보컬 분리 섹션: before는 드롭다운 아래에 "가라오케 모드" 체크박스와 ⓘ 아이콘(툴팁 "리드 보컬만 빼고 코러스는 남깁니다")이 있음 → after는 둘 다 없고 드롭다운만 있음.
- 가라오케 모델을 고를 때: before는 체크박스를 켜면 karaoke가 선택되고 드롭다운이 잠기며, 끄면 켜기 전 모델로 돌아감. 드롭다운에서 karaoke를 직접 골라도 체크박스가 켜지고 드롭다운이 잠김 → after는 드롭다운에서 다른 모델처럼 고르고, 골라도 잠기지 않음. 다른 모델로 바꾸려면 드롭다운에서 고르면 되며, 이전 모델로 자동으로 돌아가는 동작은 없음.
- 저장된 설정이 karaoke이고 karaoke가 미설치인 곡으로 만들기 창을 열면: before는 체크박스가 켜진 채 드롭다운이 잠겨 + 를 누를 수 없고, "필요한 모델: melband-roformer-karaoke [환경 설정]"으로만 받을 수 있음 → after는 드롭다운에 "melband-roformer-karaoke (미설치)"가 선택된 채 보이고, 드롭다운을 열면 그 항목에 + 가 있어 바로 받을 수 있음. 안내는 "필요한 모델: melband-roformer-karaoke. 드롭다운 항목의 + 로도 받을 수 있어요. [환경 설정]".
- 저장된 설정의 분리 모델이나 RMVPE가 미설치(지원되는 모델)일 때: before는 "필요한 모델: X [환경 설정]" → after는 "필요한 모델: X. 드롭다운 항목의 + 로도 받을 수 있어요. [환경 설정]". 빠진 모델 중 미지원·목록에 없는 것이 있으면 전과 같음.
- 처리 엔진에 다시 연결된 뒤 다시 연결 전에 만든 refresh가 늦게 불리면(예: 옛 연결에서 시작한 받기 완료 처리): before는 목록 읽기를 보내 새 연결의 진행 중 읽기를 밀어내고, 그 결과도 옛 key라 버려져 새 연결의 모델 목록이 "모델 상태를 확인하는 중입니다."에 머물 수 있음 → after는 읽지 않고 'stale'로 끝나며 새 연결의 목록 읽기가 그대로 반영됨. 'stale'을 받은 만들기 창은 판정하지 않음(r7과 같음).
- ModelRow watched, TastePanel: 동작 변경 없음(주석·테스트만).

## 변이 (되돌린 뒤 해당 테스트 → 모두 EXIT 1, 원복 뒤 EXIT 0)
- M1 드롭다운 잠금 복원(`disabled={!models || form.modelId === 'melband-roformer-karaoke'}`) → makeFlow 2건 실패
- M2 + 경로 안내 문구 제거 → makeFlow 1건 실패
- M3 + 안내 조건에서 supported 검사 제거 → makeFlow 1건('지원하지 않는 모델이 빠졌으면…') 실패
- M4 TastePanel `wanted = !element.paused`(요청 표시 무시) → tastePanel 새 테스트 실패
- M5 refresh 옛 key 가드 제거 → modelsContext 새 테스트 실패. 처음 쓴 테스트는 `await old()`라 변이 때 90초 타임아웃으로만 실패했음. 결과를 상자에 받는 방식으로 바꿔 2ms 안에 실패하게 함
- M6 언마운트 정리의 `latestRequest.current += 1` 제거 → modelsContext 언마운트 테스트 실패
- M7 ModelRow 검증을 결과와 상관없이 -1 → settingsModal it.each 2건 실패
- 변이 스크립트(scratchpad)는 파일을 원래 문자열로 되돌렸고, 최종 게이트는 원복 뒤 상태에서 돌림.

## 빈틈
- 실제 앱 화면은 보지 않음. 드롭다운 선택값 라벨이 disabled 항목이어도 보인다는 판단은 Select 소스 읽기와 목 렌더 테스트(value prop) 근거임. uiRender(실제 Electron 렌더)에는 karaoke 저장 상태 측정을 넣지 않았고, 가라오케 툴팁 측정은 지움.
- 반주기 판정과 상관없는 UI 변경이라 실제 다운로드는 하지 않음.
- docs/windows-results.md의 옛 "가라오케 모드" 언급(피드백 기록)은 그대로 둠.
- modelsContext 옛 key 가드는 key 변경 효과가 돈 뒤부터 막음. 다시 연결 직후 같은 렌더 안(효과 전)에 옛 콜백이 불리는 틈은 남음(테스트 하네스로는 만들기 어려워 재현하지 않음).

## 게이트 (thebooth-code-8, 최종 상태)
- npm run typecheck EXIT=0 / npm run lint EXIT=0 / npm test EXIT=0 (73 files, 809 tests, uiRender 1건 실행됨)
- uv run pytest -q EXIT=0 (814 passed, 11 skipped) / uv run ruff check EXIT=0 / uv run mypy src EXIT=0
- 게이트 뒤: ~/Library/Logs/thebooth/align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD 9c5ab47)
