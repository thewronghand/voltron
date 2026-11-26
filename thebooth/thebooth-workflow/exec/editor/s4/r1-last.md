# editor/s4 r1 보고 — 구간 맛보기

브랜치 `feat/editor-taste`(`cd11897`에서 분기, 확인함), 커밋하지 않음. 패키지·lock·manifest 변경 없음, 모델 내려받기 없음. 사용자 폴더·설치본·다른 스크래치는 읽지 않음.

## 1. 변경 파일

사이드카
- `src/thebooth/taste.py` (새 파일) — 계획(검사·결과 키), 작업 실행, 결과 보관·정리(최근 6개), 목록, 트랙 조회, 맛보기 전 원곡 구간, 임시 폴더 정리
- `src/thebooth/server.py` — `POST/GET /songs/{id}/taste`, `GET /songs/{id}/taste/source`, `GET /songs/{id}/taste/{taste_id}/audio`, `taste_jobs`(곡 작업과 따로 관리), 삭제 409, 시작할 때 임시 폴더 정리, 쿼리 토큰 경로 추가
- `tests/test_taste.py` (새 파일, 22개)

렌더러
- `app/src/renderer/src/features/editor/TastePanel.tsx` (새 파일) — 만들기 Modal 안의 맛보기 칸
- `app/src/renderer/src/features/editor/tasteEngine.ts` (새 파일) — Web Audio 재생기
- `app/src/renderer/src/features/editor/MakeModal.tsx` — 설정 단계에 맛보기 칸, `playhead`·`onBeforeTaste`·`onModelsChanged` props, 만들기 시작 때 재생 정지
- `app/src/renderer/src/features/editor/EditorContainer.tsx` — 편집기 재생 위치·곡 길이를 Modal에 넘기고 편집기 믹서 정지를 연결, 모델 목록 새로고침 연결
- `app/src/renderer/src/features/editor/EditorScreen.tsx` — `onTasteBridge` prop(재생 위치·곡 길이·믹서 정지)
- `app/src/renderer/src/lib/api.ts` — `SongJob.kind`·`JobSnapshot.kind`에 `'taste'`, `TasteResult`·`TasteKind`, `startTaste`·`listTastes`·`tasteTrack`·`tasteSource`
- `app/src/renderer/src/lib/jobStream.ts` — 이벤트 kind 검사에 `'taste'` 추가
- `app/tests/tastePanel.test.tsx` (새 파일, 10개), `app/tests/editorContainerFlow.test.tsx`(+1), `app/tests/jobStream.test.ts`(+1)

## 2. 판단 사항 ("정하고 보고" 항목)

사이드카
- **POST 응답**: 같은 키의 유효한 결과가 있으면 작업을 만들지 않고 `200 {taste_id, job_id: null}`(그 결과를 최근 사용으로 표시). 아니면 `202 {taste_id, job_id}`. 같은 결과 키의 작업이 이미 대기·실행 중이면 그 `job_id`를 돌려줌(중복 제출 방지). 이유: 렌더러가 결과 키를 미리 알면 재사용과 진행 중 작업에 다시 붙는 처리가 단순해짐.
- **길이**: 20초 고정. 곡 끝에 걸리면 남은 길이. **5초 미만이거나 곡 길이 밖이면 400**(한국어). 요청 때 원곡 헤더의 프레임 수(`AudioFile(...).resampled_to(44100).frames`, 전체 디코드 없음)로 먼저 검사하고, 작업 안에서 실제 디코드 길이로 다시 검사함. 영상 곡의 추출 음원이 없어 헤더를 못 읽으면 요청 때 검사는 건너뛰고 작업이 복구 뒤 검사.
- **시작 위치**: 1/100초로 반올림(`start_cs`). 결과 키와 폴더 이름이 소수점 차이로 흔들리지 않게 하려는 것.
- **원곡 읽기**: 작업은 `Library.load_source_audio`(만들기와 같음. 영상 곡은 추출 음원, 필요하면 복구)로 전체를 디코드한 뒤 `[start, start+20)`만 자름. 영상이 아닌 곡은 만들기처럼 원곡 sha256을 song.json과 맞춰 봄. 분리는 `pipeline.separate_audio`(`_release_after` 그대로), MR은 `stems.make_mr(구간 원곡, stems, 방식)`. 방식은 곡 `export_defaults.mr_method`(ExportSettings일 때), 없으면 `stems`. 렌더러 믹서와 같은 규칙.
- **곡 단위 배타**: 같은 곡에 make·export 작업이 대기·실행 중이면 맛보기 409("만들기·내보내기 작업 중에는 맛보기를 할 수 없습니다."). 맛보기 작업이 있는 곡을 **삭제하면 409**("맛보기 작업이 끝난 뒤 다시 시도하세요."). **make 시작은 409 없이 받고**, 맛보기를 취소하지 않으며 대기열 뒤로 들어감(권장안대로). export도 같음(맛보기는 곡 작업 `song_jobs`에 넣지 않음).
- **모델 오류**: 모르는 모델 400("알 수 없는 모델입니다."), 보컬 분리 모델이 아니면 400, 이 플랫폼에서 지원하지 않거나 구조를 모르면 400, **설치 안 된 모델은 409**("<모델> 모델을 먼저 받아 주세요."). 이유: 미설치는 받기로 해결되는 상태 충돌. 가짜 분리기(`separator_factory`)를 넣으면 설치 검사를 건너뜀(`prepare_make`와 같음).
- **진행 메시지**: 단계 `load` → `separate`(분리기의 진행률 그대로) → `write`. 메시지 "원곡 구간을 읽는 중…", "맛보기 분리 중 (모델)…", "맛보기 결과를 저장하는 중…".
- **보관 형식**: `곡폴더/taste/<모델>-<시작 1/100초>-20-<결과 키 앞 10자>/`에 `mr.wav`·`vocals.wav`·`mix.wav`(같은 구간 원곡) 16비트 WAV(`playback._wav` 그대로, 피크로 나눈 배율, 클립 없음)와 `meta.json`(model_id·model_key·input_sha·mr_method·source_stat·start·duration·created_at·gains). 배율은 파일마다 따로 두지 않고 meta.json 하나에 모음.
- **결과 키**: `[버전, input_sha(_separation_input_sha), model_key(_cache_key와 같은 값), MR 방식, start_cs, 20]`의 sha256. 유효 판정은 지금 곡의 input_sha·모델 키(manifest가 바뀌면 달라짐)·MR 방식·원곡 파일 stat(크기·mtime)이 meta와 같고 WAV 셋이 다 있을 때.
- **게시**: 보관함 최상위 `.taste-*` 임시 폴더(곡 폴더 밖)에 다 쓴 뒤, 라이브러리 잠금 안에서 곡을 다시 읽고(삭제됐으면 SongNotFound로 작업 실패) 원곡·모델·방식이 작업 시작 때와 같은지 확인하고 나서 폴더째 `os.replace`. 곡 폴더를 만들지 않음(`taste/`는 `mkdir(exist_ok=True)`만, `parents` 없음). 같은 키 폴더가 있으면 지우고 바꿈. 게시 뒤 같은 잠금 안에서 최근 6개만 남김(폴더 mtime 기준, 다시 쓰면 mtime 갱신). 실패·취소 때 임시 폴더는 finally에서 지움.
- **song.json**: 스키마·쓰기 변경 없음. 결과 목록은 폴더에서 읽음. (영상 곡에서 추출 음원이 사라졌을 때 `load_source_audio`의 기존 복구가 song.json을 갱신하는 것은 그대로.)
- **조회**: `GET /songs/{id}/taste` → `{items: [{taste_id, model_id, start, duration, mr_method, created_at, valid}], mr_method}`(최근 것부터, 무효 결과도 `valid:false`로 포함). `GET .../taste/{taste_id}/audio?kind=mr|vocals|mix` → WAV 스트리밍 + `X-Thebooth-Gain`(기존 `_playback_response`). 없으면 404, kind가 틀리면 400. 쿼리 토큰은 기존 오디오 경로처럼 GET에서만 받음.
- **맛보기 전 원곡 듣기**: `GET /songs/{id}/taste/source?start=` 추가. 원곡의 그 구간만 `AudioFile.seek`로 읽어(전체 디코드 없음, `load_audio`와 같은 리샘플·채널 규칙) 메모리에서 16비트 WAV + 배율로 돌려줌. 파일로 남기지 않음. 테스트에서 `load_audio` 전체 디코드의 같은 구간과 일치 확인(WAV). 이유: 렌더러가 원곡과 맛보기 결과를 같은 Web Audio 시계로 바꿔 들으려면 원곡 구간도 같은 형식의 버퍼여야 함. 기존 원곡 `<audio>`는 시계가 따로라 같은 위치 전환이 어려움.
- **임시 정리**: 사이드카가 시작할 때 `taste.sweep_temp`가 보관함 최상위 `.taste-*` 폴더 중 10분 넘은 것만 지움(`playback.sweep_temp`와 같은 규칙·나이).

렌더러
- **맛보기 칸**: 설정 단계 `<details>`(기본으로 접힘, "맛보기 · 구간을 분리해 들어 보기"). **펼치기 전에는 아무 요청도 하지 않음**(결과 목록·원곡 메타데이터). 가사 단계로 가면 숨기기만 하고 상태는 유지하며 재생은 멈춤. 만들기 진행 단계로 넘어가면 언마운트(재생기·컨텍스트 닫힘).
- **구간 기본값**: 편집기 재생 위치가 0보다 크면 그 위치, 아니면 곡 길이의 1/3, 모르면 0:00. 곡 길이는 편집기 파형(`Waveform.duration`, 분리된 곡). 파형이 없으면(첫 만들기) 칸을 펼칠 때 원곡 `<audio preload="metadata">`(`audioUrl(id,'mix')`)의 duration을 쓰고, 사용자가 시작 위치를 고치지 않았을 때만 1/3로 바꿈. 재생 위치·곡 길이는 **[다시 만들기]를 여는 순간**의 값(`EditorScreen` → `onTasteBridge` → `EditorContainer` ref → Modal `playhead`). 입력은 기존 `parseTime`·`formatTime`(m:ss, 초만 넣어도 됨), 표시 `m:ss.cc`. 곡 길이를 알고 시작이 끝에서 5초 안쪽이면 [맛보기]를 끄고 안내함.
- **모델 체크**: `purpose === 'vocal-separation'` 모델마다 체크박스. 기본 체크는 Modal을 열 때 고른 모델 하나(나중에 Modal의 모델을 바꿔도 체크는 따라가지 않음). 미설치는 "미설치 · 크기"와 [받기](기존 `POST /models/{id}/pull`, "받기 대기 중"/"받는 중 n%", 끝나면 모델 목록 새로고침). 지원 안 되는 모델은 꺼짐과 이유. **가라오케 체크와 독립**(가라오케 모델도 체크해 맛볼 수 있음).
- **제출**: 체크한 모델을 **하나씩 차례로**(앞 작업이 끝나야 다음 POST). 제출 때의 시작 위치를 그 모델 줄에 기억함(도중에 시작 위치를 바꿔도 남은 모델은 처음 구간으로 진행). 모델별 대기/진행 %(분리 단계 진행률)/완료/실패(오류 문구)/취소됨, 실패·취소된 줄에 [다시 시도], [맛보기 취소]는 실행 중 작업 취소 요청 + 남은 대기 취소. 상태는 `role="status"`. Modal을 닫아도 사이드카 작업은 계속되고, 다시 열어 같은 구간·모델을 누르면 같은 작업에 다시 붙거나 저장된 결과를 다시 씀.
- **재생기**: `AudioContext({ sampleRate: 44100 })` 하나를 첫 재생 때 만듦. 버퍼 하나씩 재생하고 **전환은 지금 위치에서 같은 오프셋으로 다시 시작**(재생 중이면 새 버퍼를 받는 동안 지금 소리를 이어 가다가 바꿈). 모델 라디오(지금 구간의 유효 결과), MR/보컬/원곡 라디오, ▶/⏸, 반복 켬/끔(`source.loop`), 위치 `m:ss.cc / 길이`. 원곡은 결과와 상관없이 `taste/source` 구간 버퍼(같은 구간 결과의 `mix.wav`와 같은 내용이라 `mix` 트랙은 받지 않음).
- **이전 결과**: 무효 결과는 **숨기고** "맞지 않는 이전 결과 n개는 숨겼습니다"만 표시. 다른 구간의 유효 결과는 "m:ss.cc부터" 버튼으로 보여 주고, 누르면 시작 위치를 그 구간으로 바꿈(재생 멈춤, 위치 0). 구간이 바뀌면 다른 구간 버퍼를 놓음.
- **메모리**: 지금 구간의 버퍼만 유지(모델 n개 × MR·보컬 + 원곡 1). Modal이 닫히거나 진행 단계로 가면 버퍼를 비우고 `context.close()`.
- **소리 겹침**: [▶]·[맛보기]를 누를 때 `onBeforeTaste` → 편집기 믹서가 재생 중이면 `mixer.pause()`. 만들기 시작(`start()`)과 설정 단계 이탈·창 숨김 때 맛보기 재생 정지.
- **kind `'taste'`와 busy**: 사이드카가 맛보기 작업을 곡의 `job`(`active_job`)에 넣지 않으므로 편집기 상단 작업 진행, "작업 중에는 저장할 수 없습니다", 타이밍 저장(`editing_job`), 화면 설정 저장, 배경·가사 변경, 곡 목록 처리 상태 모두 영향 없음(사이드카 테스트로 확인: 맛보기 실행 중 `/songs`·`/songs/{id}`의 `job`이 null, 화면 설정 PATCH 200). 렌더러는 타입과 이벤트 검사에만 `'taste'`를 추가함.

## 3. 사용자에게 보이는 동작 변화 (조건 → before / after)

- 만들기·다시 만들기 Modal 설정 단계 → before: 분리 모델·가라오케·고급만 있음 / after: 그 아래 접힌 "맛보기 · 구간을 분리해 들어 보기" 칸이 생김(펼치기 전에는 요청 없음).
- 맛보기 칸을 펼치면 → 시작 위치 입력(기본값은 2절 규칙)과 "길이 20초", 분리 모델 체크 목록(미설치는 크기와 [받기], 지원 안 됨은 꺼짐), [맛보기], 재생기(원곡은 바로 들을 수 있음, MR/보컬은 결과가 생겨야 켜짐).
- 편집기 믹서가 재생 중일 때 맛보기 [▶] 또는 [맛보기]를 누르면 → before: (없음) / after: 편집기 믹서가 멈춤.
- 맛보기 재생 중 [다음](가사 단계)·[만들기]·[가사 없이 만들기]를 누르면 → 맛보기 재생이 멈춤.
- 맛보기 작업이 대기·실행 중인 곡을 목록에서 지우면 → before: (없음) / after: 409 "맛보기 작업이 끝난 뒤 다시 시도하세요."
- 같은 곡에 만들기·내보내기가 대기·실행 중일 때 맛보기를 누르면 → 그 모델 줄이 실패와 "만들기·내보내기 작업 중에는 맛보기를 할 수 없습니다."
- 맛보기 작업 중 만들기를 누르면 → 409 없이 받고 맛보기 다음에 실행(대기열).
- 곡 폴더 → 맛보기를 하면 `taste/` 폴더가 생김(곡당 최근 6개). 곡을 지우면 곡 폴더째 휴지통(`.deleted/`)으로 함께 감.
- 사이드카 시작 → 보관함 최상위의 10분 넘은 `.taste-*` 임시 폴더를 지움.

## 4. 빈틈·TODO·확인 못 한 것

- **실제 모델 실측 안 함**(지시대로 호출 세션 몫): 실제 Demucs·RoFormer로 20초 구간 분리 시간·메모리, 구간 경계에서 모델 품질(앞뒤 문맥 없이 자른 구간이라 경계 몇백 ms가 본 만들기 결과와 다를 수 있음).
- **실제 앱 화면 확인 안 함**: 배치·좁은 창·Windows 글꼴, 실제 오디오 장치에서 전환 때의 끊김(같은 오프셋 재시작이라 전환 순간 약 20ms 틈이 생길 수 있음, 크로스페이드 없음).
- 원곡 메타데이터로 곡 길이를 읽는 경로(분리 전 곡의 1/3 기본값)는 jsdom이 없어 테스트하지 못함 — 테스트는 편집기 길이를 넘기는 경로와 0:00 경로만 다룸.
- `taste/source`의 `seek` 구간 읽기와 전체 디코드의 일치는 WAV로만 테스트함(MP3는 개발 중 한 번 손으로 확인해 일치). M4A(OS 디코더)는 확인 안 함 — 어긋나면 원곡 ↔ MR 전환 때 위치가 조금 다르게 들릴 수 있음.
- 맛보기 작업은 대기열 작업자 하나를 씀 — 맛보기 여러 개를 걸면 그동안 받기·미리보기 영상 작업도 뒤에서 기다림.
- 사이드카 요청 단계 검사(헤더 프레임 수)와 작업 안 실제 길이가 다를 수 있는 형식(일부 MP3 인코더 패딩)에서는 요청은 받았다가 작업에서 "너무 짧습니다"로 실패할 수 있음(끝 5초 근처만).
- `taste/source`는 동시에 여러 번 요청하면 각각 구간을 읽음(직렬화 안 함, 20초 분량이라 가벼움).
- Modal의 모델을 바꿔도 맛보기 기본 체크는 처음 값 그대로.
- Windows: 재생 중인 결과 폴더를 정리(6개 초과)할 때 지우지 못하면 `ignore_errors`로 넘어가 다음 정리 때 다시 시도함(실측 안 함). 같은 키 결과를 덮어쓸 때 `shutil.rmtree`가 열린 파일 때문에 실패하면 작업이 실패함.
- 예상 시간은 표시하지 않음(결정 4). 이 맥 실측 기록은 호출 세션 몫.

## 5. 게이트 (레포 루트, 파이프 없이 돌린 EXIT)

```
uv run pytest -q            EXIT=0  (706 passed, 11 skipped — 이전 684에서 새 test_taste.py 22개 추가)
uv run ruff check .         EXIT=0
uv run ruff format --check . EXIT=0
uv run mypy                 EXIT=0
cd app && pnpm test         EXIT=0  (423 passed — tastePanel 10, editorContainerFlow +1, jobStream +1 추가)
cd app && pnpm typecheck    EXIT=0
cd app && pnpm lint         EXIT=0
cd app && pnpm build        EXIT=0
```

- 기존 테스트 기대값은 고치지 않음(추가만). CLI·내보내기·`pipeline`·`playback`·`library`·`roformer`/`separate`·`SEPARATION_CACHE_VERSION`·분리 캐시 키는 바꾸지 않음(diff 없음).
- 되돌려 빨간불 확인(관측): 재생기 전환을 위치 0으로 바꾸면 tastePanel 1개 실패, 사이드카의 삭제 409 검사와 결과 재사용을 빼면 test_taste 3개 실패. 되돌린 뒤 원복.
