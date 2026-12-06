# T3 r5 실행 보고 (executor)

작업 위치: thebooth-code-8, feat/editor-steps (HEAD a89fdce 그대로, 커밋 안 함). 하위 에이전트 안 씀.

## 변경 파일
- app/package.json, app/pnpm-lock.yaml — @thewrong/ui 0.6.0 → 0.7.0 (고정 버전, `pnpm install`로 lock 갱신)
- src/thebooth/server.py — POST /models/{id}/pull 중복 방지
- tests/test_model_delete.py — 새 테스트 1건, 기존 1건 갱신(이름 변경 포함)
- app/src/renderer/src/lib/modelsContext.tsx — 받기 작업 표(`pullJobs`, `setPullJob`)를 컨텍스트로 옮김
- app/src/renderer/src/features/prepare/SettingsModal.tsx, ModelSettings.tsx — 로컬 상태 대신 컨텍스트 표 사용
- app/src/renderer/src/hooks/useJobs.ts (새 파일) — 여러 작업을 한꺼번에 구독(useJob의 여러 개 판)
- app/src/renderer/src/features/prepare/useModelInstalls.tsx (새 파일) — 드롭다운 + 설치 로직
- app/src/renderer/src/features/prepare/modelDisplay.ts — 미지원 표시를 미설치보다 먼저
- app/src/renderer/src/features/editor/MakeModal.tsx, EditorContainer.tsx — 두 드롭다운에 설치 붙임, `modelPull` prop 전달
- app/src/renderer/src/features/songs/LyricsEditor.tsx — 언어·형식 셀렉트 floating 라벨, 루비 툴팁을 진짜 목록으로
- app/src/renderer/src/features/editor/TastePanel.tsx — 남은 지적 T3 r4 처리
- 테스트: tests/makeFlow.test.tsx(설치 4건 추가, 기존 1건 갱신, useJobs 목), tests/useJobs.test.tsx(새 파일), tests/settingsModal.test.tsx, tests/editorContainerFlow.test.tsx(목만), tests/lyricsEditorLifecycle.test.tsx, tests/tastePanel.test.tsx(1건 추가, 2건 갱신), tests/tastePlayer.test.ts, tests/fixtures/uiRender.tsx + tests/uiRender.test.ts(실제 Electron 렌더 측정 추가)

## 처리·판단
1. **0.7.0**: npm 레지스트리에 0.7.0이 있어 그대로 올림. typecheck가 새 타입(`action`, `status`, `labelMode`, Tooltip `content: ReactNode`)을 받는 것 확인.
2. **드롭다운 + 설치** (`useModelInstalls`)
   - 대상: 보컬 분리 드롭다운 전체와 음높이 추출의 RMVPE. `installed=false`이고 `supported=true`인 항목만 `action {label:'설치', icon:<Plus/>}`를 받음. 항목은 기존처럼 `disabled`(선택 불가). FCPE(패키지에 포함)·설치된 모델·미지원 모델은 액션 없음.
   - 누르면 `api.pullModel(id)`(ModelRow와 같은 API)를 부르고 받은 job_id를 **컨텍스트의 공유 표**에 적음. 환경 설정의 ModelRow도 같은 표에서 jobId를 읽으므로, 한쪽에서 시작한 받기를 다른 쪽이 같은 작업으로 보여 줌. 서버도 같은 모델의 진행 중 작업을 돌려주므로 두 곳에서 거의 동시에 눌러도 작업은 하나.
   - 진행 중에는 `action`을 빼고 `status`를 줌: 요청·연결 중 "준비 중", 대기 "대기 중", 받는 중 "37%"(진행률 모르면 "받는 중", 100%면 "확인 중"), 완료 뒤 목록을 다시 읽는 동안 "확인 중".
   - 완료(done)면 `refresh()`로 목록을 다시 읽고, 그 뒤 설치된 것으로 나오면 항목이 켜짐. **자동 선택은 하지 않음** — 사용자가 다른 모델을 골라 둔 상태에서 받기가 끝났을 때 선택이 바뀌면 맛보기·만들기 대상이 몰래 바뀌기 때문(지시와 같은 판단). 다시 읽은 뒤에도 미설치면 다시 +가 나옴.
   - 실패: 요청 거절(API 오류)·작업 실패(failed)·진행 연결 오류는 `"<모델 id>: <오류>"`를 MakeModal의 기존 오류 표시와 같은 모양(`role="alert"`, rose 상자)으로 드롭다운 아래에 보이고, 다시 +가 나옴. 실패·취소에도 목록을 다시 읽음(ModelRow와 같은 이유: 일부만 받았을 수 있음). 다시 +를 누르면 안내를 지움.
   - **창을 열기 전에 이미 끝난 실패**(예: 예전에 환경 설정에서 실패한 작업)는 다시 알리지 않음. 이 화면에서 진행 중인 모습을 본 작업만 실패·취소·완료를 알림.
   - 낭독: MakeModal에 늘 마운트된 `role="status"` sr-only 한 줄에 "○○ 받는 중", "○○ 설치를 마쳤어요", "○○ 받기를 취소했어요"만 넣음. 진행률 %는 넣지 않음(옵션 안 `status`에만 있고, 라이브러리 설명대로 옵션 이름에 포함되므로 그 항목에 가면 들림).
   - 여러 작업 구독은 `useJobs`(새 훅)로: 작업 id 목록을 한 번씩 구독하고, 각 상태가 그대로면 같은 객체를 돌려줌(useSyncExternalStore 무한 렌더 방지). 스트림은 jobStream이 공유하므로 ModelRow와 같은 작업이면 EventSource는 하나.
3. **서버 중복 방지**: `pull()`이 song_library.lock 안에서 `pull_jobs[model_id]`의 작업이 queued/running이면 새 작업 없이 `{"job_id": 그 작업}`(202, 기존 응답 형태)을 돌려줌. force도 이 검사를 먼저 하므로 받는 중이면 파일을 지우지 않고 같은 작업을 돌려줌. 취소 요청 중(cancel_requested)이지만 아직 running인 작업도 그대로 돌려줌(새로 만들면 같은 폴더에 두 작업이 동시에 씀) — 이 경우 사용자는 곧 "취소됨"을 보고 다시 눌러야 함.
4. **floating 라벨**: LyricsEditor 언어·형식 Select는 원래 `variant="box"`(확인). 바깥 `<label>`+div를 없애고 `label`/`labelMode="floating"`/`containerProps={{ className: 'w-full max-w-xs' }}`로. 행이 섹션(p-6) 첫 줄이라 위 여백이 충분해 별도 여백은 넣지 않음 — 실제 Electron 렌더에서 라벨이 트리거 위로 약 7.8px 나오고, overflow가 visible이 아닌 조상 어디에도 잘리지 않음을 측정(720/1000/1100px 폭 모두). MakeModal의 "모델" 셀렉트 두 개는 지시 범위 밖이라 그대로(labelOption="sustain").
5. **툴팁 불릿**: `RUBY_HINT`를 `<ul className="list-disc space-y-0.5 pl-4"><li>…</li></ul>` ReactNode로(불릿 문자·U+00A0 공백 흉내 제거). aria-describedby용 hidden `<ul>`(항목 끝 마침표)은 그대로. **KARAOKE_HINT는 바꾸지 않음** — 불릿·줄바꿈 흉내가 없는 한 문장이라 한 줄 문자열이 맞다고 판단. 그 밖에 불릿 문자로 흉내 낸 툴팁은 코드에서 찾지 못함(IconAction의 hint는 문자열 한 줄).
6. **남은 지적 T3 r4 5건**
   - [MEDIUM] sourceFailed: 메타데이터를 읽기 **전** 오류만 원곡 ▶를 끔. 메타데이터를 읽은 뒤 오류는 ▶를 끄지 않고 "원곡을 재생하지 못했습니다."(role=alert)만 보이며, 다시 누르면 `element.error`가 있을 때 `load()`로 새로 읽고 재생. 꺼진 뒤라도 `loadedmetadata`·`playing`이 오면 해제.
   - [MEDIUM] 진행률 span의 aria-hidden 제거(status 밖 일반 텍스트). 테스트 단언 갱신.
   - [LOW] 꺼진 원곡 ▶에 `aria-describedby`로 이유 문구 연결(곡 길이를 모르면 "시작 위치를 정할 수 없어요" 줄, 알면 실패 안내 줄).
   - [LOW] 안내 문구: "원곡을 읽지 못해 원곡을 들을 수 없어요." → "원곡을 읽지 못해 위 원곡 플레이어로는 들을 수 없어요."(뒤 문장 그대로).
   - [LOW] tastePlayer.test: 원곡 받는 중 결과 0개로 idle이 된 뒤 늦게 온 loaded(SRC)가 재생하지 않음을 고정.

## 동작 변경 (발생 조건 → before / after)
- 만들기 창에서 받지 않은(지원되는) 모델이 있으면: 드롭다운 항목이 "(미설치)"로 꺼져 있고 받으려면 환경 설정으로 가야 함 → 항목 끝에 + 아이콘(마우스) / 그 항목에서 Shift+Enter(키보드)로 바로 받기 시작. 받는 동안 + 자리에 "대기 중"/"37%"/"확인 중", 끝나면 항목이 켜짐(선택은 그대로).
- 만들기 창에서 받기가 실패하면: (기능 없음) → 드롭다운 아래 빨간 상자 "melband-roformer: <오류>" + 다시 + 가능.
- 이 플랫폼에서 못 쓰고 설치도 안 된 모델이 드롭다운에 있으면: 라벨 "(미설치)" → "(지원하지 않음)"(받을 수 없으니 + 없음).
- 같은 모델을 받는 중에 다시 받기 요청(두 화면, 빠른 연타 등)이 오면: 서버가 받기 작업을 하나 더 만들어 같은 폴더에 동시에 씀 → 진행 중인 작업 id를 돌려줌(새 작업 없음).
- 받는 중인 모델을 환경 설정에서 [재설치]하면: 409 "이 모델을 받는 중입니다…" 오류 → 오류 없이 진행 중인 받기 작업을 이어 보여 줌(파일은 지우지 않음).
- 만들기 창에서 시작한 받기를 환경 설정에서 열면: (만들기 창 기능 없음) → ModelRow가 같은 작업의 진행률·취소 버튼을 보여 줌. 반대 방향도 같음.
- 가사 넣기 화면 언어·형식: 셀렉트 위에 굵은 "언어"/"형식" 라벨 줄 → 테두리 노치에 떠오른 작은 라벨(행 높이가 그만큼 줄어듦).
- 루비 처리 ⓘ 툴팁: "• 일본어 … 지원   • 가사 정렬 후 …"가 한 줄 → 최대 20rem 폭 안의 두 줄 글머리 목록.
- 맛보기 원곡을 메타데이터를 읽은 뒤 재생하다 오류가 나면: 원곡 ▶가 꺼져 재마운트 전까지 다시 못 누름 → ▶는 켜진 채 "원곡을 재생하지 못했습니다." 안내, 다시 누르면 새로 읽어 재생 시도.
- 원곡을 처음부터 못 읽어 ▶가 꺼진 뒤 나중에 메타데이터를 읽게 되면: 계속 꺼짐 → 다시 켜짐.
- 원곡 실패 안내 문구(곡 길이를 아는 경우): "원곡을 들을 수 없어요" → "위 원곡 플레이어로는 들을 수 없어요"; 스크린리더는 꺼진 ▶에서 이 이유를 설명으로 들음(전에는 연결 없음).
- 맛보기 진행률 %: 가상 커서로도 안 읽힘 → 가상 커서로 읽힘(라이브 낭독은 여전히 단계만).

## 변이 (되돌린 뒤 해당 테스트 → 모두 EXIT 1, 원복 확인)
- 서버: 진행 중 작업 반환 제거 → test_pull_reuses_running_job_for_same_model + test_delete_refused_and_reinstall_reuses_job_while_downloading 실패
- 미지원에도 액션 → makeFlow '받을 수 있는 미설치 모델만…' 실패
- 완료 뒤 refresh 제거 → makeFlow '+를 누르면 받기를 시작하고…' 실패
- 작업 실패 안내 제거 → makeFlow '받기에 실패하면…' 실패
- "열기 전 끝난 실패는 안 알림" 조건 제거 → makeFlow '환경 설정에서 받는 중인 모델은…' 실패
- 진행 중에도 액션 → makeFlow 2건 실패
- 연결 오류를 진행 중으로 취급 → makeFlow '받기에 실패하면…' 실패
- useJobs 같은 객체 캐시 제거 → useJobs 테스트 실패
- SettingsModal이 컨텍스트 표를 안 씀 → settingsModal '모델 받기 작업 id는 모델 목록 컨텍스트의 표를 쓴다…' 실패
- modelOption 미지원 우선 원복 → makeFlow '받을 수 있는 미설치 모델만…' 실패
- loadedmetadata 해제 제거 / aria-describedby 제거 / 문구 원복 → tastePanel '원곡을 읽지 못하고…' 실패
- 메타데이터 뒤 오류도 비활성 / load() 재시도 제거 → tastePanel '메타데이터를 읽은 뒤의 원곡 오류는…' 실패
- 진행률 aria-hidden 복원 → tastePanel '결과 플레이어는 처음에 꺼져 있고…' 실패
- tastePlayer: idle에서 늦은 원곡 loaded를 시작하게 → '원곡을 듣는 중이거나 받는 중이어도 멈춘다' 포함 4건 실패
- floating 라벨 제거 / RUBY_HINT를 문자열로 → lyricsEditorLifecycle '가사 입력 라벨·…' 실패
- install()의 "진행 중이면 무시" 가드는 UI에서 액션이 사라져 닿을 길이 없어 변이로 확인하지 않음(방어 코드).

## 실제 화면 확인 (Electron 렌더, tests/uiRender)
- 만들기 창에서 드롭다운을 열면 미설치 항목에 24px + 아이콘(title "설치"), 옵션에 `aria-keyshortcuts="Shift+Enter"`. 아이콘을 누르면 pullModel이 한 번 불리고 목록은 열린 채, 선택은 htdemucs 그대로.
- 가사 넣기 언어 라벨: 트리거 위로 약 7.8px, 잘림 없음.

## 빈틈
- **실제 모델 다운로드는 하지 않음**(지시대로). 서버는 file_server 픽스처, 화면은 목/가짜 pullModel로만 확인. 실제 사이드카에 붙여 받는 중 진행률이 드롭다운에 흐르는 모습, 완료 후 항목이 켜지는 모습은 실제 앱에서 보지 않음.
- 실제 앱 화면(전체 앱 실행)에서 드롭다운·툴팁 목록 모양은 눈으로 보지 않음. 툴팁 목록(`list-disc`) 모양은 실제 렌더 측정에 넣지 않음.
- VoiceOver/NVDA 실제 낭독(설치 시작·완료 알림, 옵션 안 % 낭독, 꺼진 ▶의 설명)은 안 들어 봄.
- **가라오케 모드 체크 시 + 경로 없음**: 가라오케 모드를 켜면 보컬 분리 드롭다운이 잠기므로(기존 동작), 가라오케 모델이 미설치면 이 창에서 + 를 누를 수 없고 여전히 "필요한 모델: melband-roformer-karaoke [환경 설정]" 안내뿐. 체크를 끄면 드롭다운에서 받을 수 있음. UI 결정이 필요해 건드리지 않음.
- 만들기 창의 "필요한 모델: … [환경 설정]" 안내와 '필요한 모델을 환경 설정에서 받아 주세요.' 문구는 그대로(+ 경로를 문구에 넣지 않음).
- 서버 중복 방지는 같은 프로세스의 `pull_jobs` 기준. CLI(`thebooth models pull`)로 동시에 받는 경우는 막지 않음(기존과 같음).
- 원곡 메타데이터 뒤 오류 → load() 재시도는 가짜 Audio로만 확인.

## 게이트 (thebooth-code-8)
- npm run typecheck EXIT=0 / npm run lint EXIT=0 / npm test EXIT=0 (72 files, 786 tests, uiRender 포함)
- uv run pytest -q EXIT=0 (813 passed, 11 skipped) / uv run ruff check EXIT=0 / uv run mypy src EXIT=0
- 게이트 뒤: ~/Library/Logs/thebooth/align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD a89fdce).
