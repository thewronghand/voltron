# 0.5단계 스파이크 — JASSUB 미리보기 실측 기록

2026-11-19. 설계안 `설계안.md` 4-1·4-3·7절(0.5단계)·8절의 위험을 버리는 코드로 확인한 결과다.

표기: **[실측]** 이번에 직접 잰 값, **[추정]** 재지 않은 판단(이유를 적음).

## 결론 — **조건부 채택 가능**

JASSUB는 앱의 `app://` 스킴과 단일 스레드에서 문제없이 돌고, 같은 ASS를 내보내기 libass(0.17.5)와 **사실상 같은 픽셀**로 그린다(위치 차 0px). 다만 아래 네 가지 조건 없이는 결과와 다르게 보이거나 메모리를 크게 쓴다.

1. **CSP에 `'wasm-unsafe-eval'` 추가**: 지금 CSP에서는 JASSUB가 생성자에서 바로 실패한다.
2. **글꼴 이름을 파일 안의 family 이름으로 맞춤**: 같은 글꼴 파일을 넘겨도 ASS의 `Hiragino Sans`를 찾지 못해 Liberation Sans로 바뀌고 한글이 네모(□)로 나온다. 내보내기 ASS 글꼴 이름을 `Hiragino Sans W7`(굵게)·`Hiragino Sans W4`(박스)로 바꾸면 두 렌더러가 같은 파일을 고른다. ffmpeg 결과는 바뀌지 않는다(8개 ASS × 450프레임 동일).
3. **한글 대체 글꼴을 `defaultFont: 'Apple SD Gothic Neo'`로 지정**: 일본어 스타일 줄에 들어간 한글을 내보내기(CoreText)와 같은 `AppleSDGothicNeo-Bold`로 대체한다.
4. **글꼴은 필요한 면만 잘라 미리 넘김**: Apple SD Gothic Neo TTC(55MB, 18면)를 통째로 넘기면 렌더러 상주 메모리가 +214MB 늘고, Regular·Bold 두 면만 넘기면 +65MB다. 렌더 결과는 바이트까지 같다.

## 환경 [실측]

- macOS(Darwin 25.5.0) arm64. 디스플레이 DPR 1, 60Hz(rAF 간격 16.7ms).
- Electron 45.3.1. 원래 체크아웃(`thebooth-code/app/node_modules/electron`)의 바이너리를 썼다. 워크트리에서는 pnpm이 빌드 스크립트 승인을 요구해 Electron 내려받기(postinstall)가 돌지 않았다.
- `jassub` **2.5.34**(npm 배포 2026-11-05 05:12Z, 측정 시점 14일 경과). 함께 받은 하위 의존성 4개: `abslink` 1.3.1, `throughput` 1.0.2, `lfa-ponyfill` 1.1.1, `rvfc-polyfill` 1.0.8. 모두 배포 2주가 넘었다. 2.5.35(11-05 15:10Z)는 13일 16시간 경과라 제외했다. jassub는 11-04~11-16에 12번 배포될 만큼 자주 바뀐다.
- 내보내기 ffmpeg: `~/Library/Application Support/thebooth/models/ffmpeg-macos-arm64/ffmpeg` 9.0.2(Martin Riedl), libass `tarball: 0.17.5`, 글꼴 공급자 `coretext`(ffmpeg debug 로그).
- 작업 위치: 워크트리 `thebooth/thebooth-code-2`, 브랜치 `spike/jassub`(커밋 안 함, 머지·푸시하지 않음). 원래 체크아웃은 건드리지 않았다.

---

## 1. `app://` + CSP 아래 기동 [실측]

시험 방법: 앱 main의 스킴 등록(`standard, secure, supportFetchAPI, corsEnabled`)·`protocol.handle('app')`·권한 거부 핸들러·창 설정(`contextIsolation`, `sandbox`, preload)을 그대로 옮긴 시험 main(`spike/main.mjs`)이 `app://thebooth/<페이지>`를 연다. 페이지는 앱 `index.html`의 CSP meta를 글자 그대로 복사했다.

| CSP | 결과 |
|---|---|
| 지금 그대로(`script-src 'self'`) | **실패.** `new JASSUB()`가 생성자 안 `JASSUB._test()`의 `new WebAssembly.Module(...)`에서 `CompileError: ... 'unsafe-eval' is not an allowed source` 오류를 낸다. `securitypolicyviolation` 이벤트: `script-src blocked=wasm-eval` |
| `script-src 'self' 'wasm-unsafe-eval'` | **성공.** 첫 생성 ready까지 약 200ms, 이후 30~70ms. SIMD판 wasm(`jassub-worker-modern`)을 골랐다 |

- 고칠 곳은 `script-src`에 `'wasm-unsafe-eval'` 하나뿐이다. `connect-src`(지금 `http://127.0.0.1:*`만 허용)는 고치지 않아도 된다. 워커가 `app://`에서 wasm을 `fetch`해도 막히지 않았다. 워커는 같은 출처 URL로 만들어지고, `app://` 응답에 CSP 헤더가 없어 페이지 meta CSP를 물려받지 않기 때문이다 [추정: Chromium 워커 CSP 규칙. 동작은 실측]. 나중에 `app://` 응답 헤더로 CSP를 보내게 바꾸면 워커에도 `connect-src 'self'`와 `'wasm-unsafe-eval'`이 필요해질 수 있다 [추정].
- `app://` 응답 형식: 워커 `text/javascript`, wasm `application/wasm`(앱 핸들러의 `net.fetch(file://)`가 붙임).
- `crossOriginIsolated=false`라 단일 스레드로 돈다(`THREAD_COUNT=1`). COOP/COEP는 필요 없다.
- **설계안 정정**: `window.queryLocalFonts`는 `app://` 페이지에 **있다**(`typeof === 'function'`). 설계안의 "없음"은 보안 컨텍스트가 아닌 `about:blank`에서 잰 값이었다. 그래도 쓰지 않는다. 앱은 권한 요청을 모두 거부하고, 글꼴은 아래 방식으로 명시해서 넘긴다. JASSUB 옵션은 `queryFonts: false`다.
- 번들(vite): 워커 135KB, wasm 2개 각 2.1MB(SIMD판·비SIMD판), `lfa-ponyfill`의 원격 글꼴 목록 청크 55KB, 기본 글꼴 `default.woff2` 146KB(Liberation Sans). 원격 글꼴 청크는 쓰지 않는데도 번들에 들어간다.

## 2. 글꼴 [실측]

### 내보내기 libass가 고르는 파일 (ffmpeg `-loglevel debug`의 `fontselect`)

| ASS 요청 | 고른 파일 · PostScript 이름 |
|---|---|
| `Hiragino Sans`, 700(JP, `Bold=-1`) | `/System/Library/Fonts/ヒラギノ角ゴシック W7.ttc`, `HiraginoSans-W7` |
| `Hiragino Sans`, 400(BOX) | `ヒラギノ角ゴシック W4.ttc`, `HiraginoSans-W4` |
| `Hiragino Sans`, 700에 없는 **한글 글자** | `/System/Library/Fonts/AppleSDGothicNeo.ttc`, `AppleSDGothicNeo-Bold` (CoreText 대체) |
| `Apple SD Gothic Neo`, 700(PRON) | `AppleSDGothicNeo.ttc`, `AppleSDGothicNeo-Bold` |
| `Apple SD Gothic Neo`, 400(TRANS) | `AppleSDGothicNeo.ttc`, `AppleSDGothicNeo-Regular` |

가짜 굵게(faux bold) 없이 W7 면을 그대로 쓴다. 파일 크기: W4 7.2MB(2면), W7 3.6MB(2면), Apple SD Gothic Neo 55MB(18면).

### main이 같은 파일을 넘기는 방식 — 그대로는 안 됨

시험: main이 고정 목록의 키(`hiragino-w4`/`hiragino-w7`/`sdgothic`)로만 파일을 읽어 IPC로 `Uint8Array`를 넘기고, 렌더러가 `fonts: [...]`로 JASSUB에 준다. 렌더러는 임의 경로를 보낼 수 없다.

| 설정 | JASSUB 결과(libass 로그) | 화면 |
|---|---|---|
| 원래 ASS + 세 파일 전부 | `Using default font family: (Hiragino Sans, 700) -> LiberationSans`, 한글은 `failed to find any fallback with glyph 0xC6B0…` | 영문은 Liberation Sans 보통 굵기, **한글은 네모** |
| 원래 ASS + 글꼴 없음 | 위와 같음 | 위와 같음 |
| ASS 이름 `Hiragino Sans W7` + 세 파일, 기본 글꼴 지정 안 함 | W7은 찾지만 한글 대체가 없음 | 한글 네모 |
| **ASS 이름 `Hiragino Sans W7` + 세 파일 + `defaultFont: 'Apple SD Gothic Neo'`** | `Using default font family: (Hiragino Sans W7, 700) -> AppleSDGothicNeo-Bold` | **내보내기와 같음**(3절) |
| 위 + 한글 글꼴을 `availableFonts`(지연 로드)로 | 첫 그리기는 한글이 빠지고, 글꼴을 받은 뒤 다시 그리면 같아짐 | 깜빡임(FOUT) |

캡처: `spike/fonts-name-mismatch-B-720p-box-t4.0.png`(위에서부터 내보내기 프레임 / 같은 파일을 넘긴 JASSUB / 이름·기본 글꼴을 고친 JASSUB).

원인: 글꼴 파일의 name 테이블을 직접 읽어 확인했다(`spike/tools/names.py`). 히라기노 파일의 family 이름(name ID 1)은 `Hiragino Sans W4`·`Hiragino Sans W7`이고, `Hiragino Sans`는 typographic family(ID 16)에만 있다. 내보내기의 CoreText 공급자는 ID 16으로 찾는다. 메모리 글꼴만 쓰는 JASSUB의 libass는 ID 1·4(전체 이름)로만 찾는다 [추정: libass 메모리 글꼴 이름 처리 방식. 동작은 실측]. Apple SD Gothic Neo는 Mac 플랫폼 ID 1이 `Apple SD Gothic Neo`라 이름 그대로 찾혔다.

- **ASS 이름을 바꿔도 내보내기 결과는 같다** [실측]: 원래 ASS와 `Hiragino Sans W7`/`W4`로 바꾼 ASS를 같은 ffmpeg로 그렸을 때 8개 ASS 모두 **450프레임(yuv420p 원시값)이 바이트까지 동일**했다. ffmpeg도 `Hiragino Sans W7` 이름으로 같은 W7 파일을 고른다(로그 확인). MP4 파일 바이트까지 같은지는 재지 않았다.
- 한글 대체는 **기본 글꼴 하나뿐**이다. 히라기노에도 Apple SD Gothic Neo에도 없는 글자(이모지, 드문 한자 등)는 CoreText가 다른 글꼴로 대체하지만 JASSUB는 대체하지 못한다 [추정: 시험 가사에 그런 글자가 없어 재지 않음].
- **면만 잘라 넘기기** [실측]: TTC에서 면 하나의 표를 그대로 복사해 단일 sfnt로 다시 쓰는 30줄 스크립트(`spike/tools/ttcface.py`)로 Apple SD Gothic Neo Regular(면 0, 3.2MB)·Bold(면 6, 3.2MB)를 꺼내 넘겼다. 48장 캡처가 TTC를 통째로 넘겼을 때와 **바이트까지 동일**했다. 메모리는 5절 참조.

## 3. 내보내기 프레임 대 JASSUB 캔버스 [실측]

### 방법

- 시험 가사(직접 만듦, `spike/make_ass.py`)를 `lyrics.load` → `subtitles.generate`에 넣어 ASS를 만들었다. 정렬 결과만 가짜 `Word`(줄 i를 1.5+3i초부터 3초 동안 고르게)로 넣었다.
  - 세트 A(보조 파일 있음): 일본어 원문 + 한글 발음(PRON) + 번역(TRANS) 3줄. 원문은 일본어 굵게.
  - 세트 B(보조 파일 없음): 원문 줄에 한글, 영문, 섞인 줄(영문·한글·일본어·숫자).
  - 720p·1080p × 박스 켬·끔 = 8개 ASS. 시각 6개: 2.0·3.7·5.0·8.0·11.0·12.5초(30fps 프레임 60·111·150·240·330·375). 채움(`\kf`)이 진행 중인 시각, 두 블록이 함께 보이는 시각, 채움이 끝난 블록을 포함한다.
- 기준 프레임 3가지(같은 ffmpeg):
  - **ff444**: `color → format=yuv444p,ass` (색 다운샘플링 없음) → RGB.
  - **ff420**: 내보내기와 같은 필터 그래프 `color → ass`(yuv420p) → RGB.
  - **MP4**: 실제 내보내기 함수 `video.render()`로 만든 MP4(직접 만든 사인파 소리)에서 같은 프레임을 디코드.
- JASSUB: 캔버스 CSS 크기 = 해상도(DPR 1), 고친 ASS(이름 W7) + 세 글꼴 + `defaultFont`. 워커의 `_drawCapture(t)`(테스트용 내부 메서드)로 RGBA를 읽어 같은 배경색(#101418) 위에 합성했다.
- 지표: 글자·박스·외곽선이 있는 픽셀(어느 한쪽이라도 배경과 3 넘게 다른 곳) 중 채널 최대 차이가 16·48을 넘는 비율, 평균·최대 차이, 위·아래 블록의 글자(밝은 픽셀)·박스/외곽선(어두운 픽셀) 경계 상자 차이.

### 결과 (전체 수치: `spike/pixel-compare.csv`)

| 비교 | 16 넘게 어긋난 픽셀 비율 | 48 넘게 | 평균 차이 | 위치 차(경계 상자) |
|---|---|---|---|---|
| **JASSUB 대 ff444** (렌더러 차이만) | 0.000%(채움 진행 시각 3.7초만 0.006~0.045%) | 같음 | 0.4~1.0 | **0px**(B 720p 박스 끔에서 그림자 아래 끝 1px) |
| ff444 대 ff420 (yuv420 색 다운샘플링) | 박스 켬 0.5~5.8%, 박스 끔 1.8~19.4% | 0.1~4.7% | — | — |
| ff420 대 MP4 (x264 압축) | 0.2~5.0% | ≈0% | — | — |
| JASSUB 대 MP4 (사용자가 보게 될 차이) | 박스 켬 0.7~7.1%, 박스 끔 2.3~22.1% | 0.2~4.6% | — | 0px |

- 박스 켬·끔, 720p·1080p, 한글·일본어(굵게)·영문·섞인 줄, 세트 A의 PRON·TRANS에서 **글자 위치·박스 폭·박스 위치가 모두 같다.** 박스 안 픽셀 값도 같다(내보내기 5,7,9 / JASSUB 6,8,10, 이론값 6.4,8.0,9.6).
- 3.7초에서 최대 차이 194는 채움 경계 **한 열**(예: A 720p x=388 한 줄 20픽셀)이다. `\kf` 진행 위치가 1px 다른 것으로, 시각을 ms로 반올림하는 차이로 본다 [추정].
- JASSUB와 MP4의 차이는 거의 전부 **내보내기 쪽 yuv420 색 다운샘플링**(파란 채움 글자 가장자리가 MP4에서 번짐)과 x264 압축에서 온다. 미리보기가 결과보다 가장자리가 조금 더 또렷할 뿐 폭·위치는 같다. 박스를 끄면 비율이 큰 것은 분모(잉크 픽셀)가 작아서다.
- libass 버전 차(JASSUB에 묶인 libass와 0.17.5)는 이 시험 범위에서 렌더 차이를 만들지 않았다. 2.5.34에 묶인 libass 커밋은 확인하지 않았다.

캡처(위에서부터 실제 MP4 프레임 / JASSUB / |JASSUB−ff444|×8):
- `spike/compare-A-720p-box-t3.7.png` — 일본어 굵게+발음+번역, 박스, 채움 진행 중
- `spike/compare-A-720p-nobox-t5.0.png`
- `spike/compare-B-720p-nobox-t5.0.png` — 한글 줄(한글 대체 글꼴)·영문 줄
- `spike/compare-B-720p-box-t8.0.png` — 섞인 줄
- `spike/compare-A-1080p-box-t3.7.png`, `spike/compare-B-1080p-nobox-t8.0.png` — 1080p(블록 부분 잘라냄)

### 측정 도구 함정 (기록용)

ffmpeg에서 `format=rgb24,ass=...`로 RGB에 합성하면 반투명 박스가 거의 사라진다(박스 안 16,17,19, 내보내기 경로는 5,7,9). 앱 내보내기는 이 경로를 쓰지 않는다. 다만 기준 프레임을 RGB 합성으로 뽑으면 엉뚱한 차이가 나므로, 비교는 yuv 경로(ff444/ff420)로 했다.

## 4. 단일 스레드 렌더 속도 [실측]

방법: 보이는 창(DPR 1, 60Hz)에서 `requestAnimationFrame`마다 `manualRender({ mediaTime })`를 부르며 10초 동안 재생을 흉내 냈다(A 세트 1.5초부터: 두 블록, 채움 진행, 박스). 렌더 시간은 `manualRender` 호출부터 promise가 끝날 때까지(워커 왕복 + libass + 그리기)다.

| 캔버스(=렌더 크기) | ASS | 프레임당 평균 | p95 | p99 | 최대 | rAF 간격 p99 | 25ms 넘는 간격 | 버린 프레임 |
|---|---|---|---|---|---|---|---|---|
| 640×360 | 720p 박스 | 0.48ms | 0.6 | 0.9 | 15.6 | 17.7ms | 0 | 2/603 |
| 960×540 | 1080p 박스 | 0.50ms | 0.7 | 0.8 | 14.1 | 17.6ms | 0 | 1/603 |
| 1280×720 | 720p 박스 | 0.51ms | 0.7 | 1.1 | 14.0 | 17.7ms | 0 | 1/603 |
| 1920×1080 | 1080p 박스 | 0.51ms | 0.7 | 1.0 | 16.2 | 17.7ms | 0 | 2/603 |
| 1920×1080 | B 1080p 박스 끔 | 0.50ms | 0.7 | 0.8 | 15.7 | 17.6ms | 0 | 2/604 |

- 끊김 없음. 최대 14~16ms와 버린 프레임 1~2개는 시작 직후(크기 확정·글리프 처음 그리기)에만 나왔다.
- 단일 스레드로 충분하다. COOP/COEP는 켜지 않는다(설계안 판단 유지).
- 못 잰 조건: 영상 재생·오디오 재생을 함께 돌렸을 때의 부하, Retina(DPR 2) 실제 창. 다만 1920×1080 렌더는 DPR 2에서 960×540 모니터와 같은 픽셀 수다.

## 5. 메모리 [실측]

방법: 변형마다 **새 Electron 프로세스**에서 측정했다. 측정 전마다 `gc()`를 두 번 부르고(`--js-flags=--expose-gc`) 2.5초 기다렸다. 렌더러 프로세스의 `footprint`(macOS 활성 상태 보기의 "메모리"와 같은 값)를 기준으로 하고 RSS도 함께 적었다. RSS는 해제한 뒤에도 회수 가능한 페이지가 남아 높게 보인다.

### 스템 AudioBuffer — 4분, 스테레오 2개 + 모노 1개 (직접 만든 사인파)

| 방식 | 버퍼 계산값 | 올린 뒤 footprint | 순간 최고(디코드 직후) | 재생 중 | 놓은 뒤 |
|---|---|---|---|---|---|
| `createBuffer` 44.1kHz에 직접 채움 | 202MB | **+204MB** (RSS +208) | +204 | +204 | +2 |
| 16비트 WAV(44.1kHz)를 `decodeAudioData`, 컨텍스트 44.1kHz | 202MB | **+207MB** (RSS +316) | **+309MB** | +208 | +5 |
| 같은 WAV, 컨텍스트 기본값 | 220MB | +225MB | +326MB | +225 | +5 |

- 설계안의 계산(≈210MB)이 맞다. 놓으면 footprint가 돌아온다.
- **이 맥의 `AudioContext` 기본 샘플레이트는 48000Hz**다. 44.1kHz WAV가 48kHz로 리샘플되어 버퍼가 9% 커지고 샘플도 바뀐다. `new AudioContext({ sampleRate: 44100 })`를 명시해야 한다.
- `decodeAudioData` 중에는 WAV 원본(16비트, 약 101MB)과 풀린 버퍼가 함께 있어 최고치가 약 +100MB 높다. 하나씩 디코드하고 원본 `ArrayBuffer` 참조를 바로 놓으면 최고치가 줄어든다 [추정: 하나씩 디코드는 재지 않음].
- 오디오 출력은 별도 유틸리티 프로세스(약 46MB)가 하나 더 생긴다. 렌더러 수치에는 들어 있지 않다.

### JASSUB (글꼴 포함)

| 글꼴 전달 | 상주(gc 후) footprint | 순간 최고 | destroy 후 |
|---|---|---|---|
| 글꼴 없음 | +20MB | +20 | +7 |
| 히라기노 W4+W7(TTC 2개, 10.8MB) | +48MB | +68 | +9 |
| **히라기노 W4+W7 + SD Gothic Regular·Bold 면만(6.3MB)** | **+65MB** | +98 | +8 |
| 히라기노 W4+W7 + SD Gothic TTC 통째(55MB) | +214MB | +340 | +8 |

- 글꼴 바이트는 IPC 복사본, 워커로 보내는 복사본, WASM 힙 복사본으로 여러 번 복사되고, WASM 힙은 줄어들지 않는다. 그래서 큰 TTC를 넘기면 파일 크기의 몇 배를 쓴다.
- 편집기 예상 합계(4분 곡): 스템 약 207MB + JASSUB 약 65MB ≈ **렌더러 +270MB** [실측값을 더함. 영상·화면 UI 몫은 제외].

---

## 설계안에 반영할 변경점

1. **4-1 CSP**: `script-src 'self' 'wasm-unsafe-eval'`. 다른 지시문은 그대로 둔다. "[추정: 필요할 가능성 높음]"을 실측으로 바꾼다.
2. **4-1 Electron 조건**: `queryLocalFonts`는 `app://`에 있다(`about:blank` 측정값 정정). 그래도 쓰지 않고 `queryFonts: false`로 둔다.
3. **4-1 글꼴**(가장 큰 변경):
   - 내보내기 ASS의 글꼴 이름을 파일 안의 family 이름으로 바꾼다. 맥은 JP `Hiragino Sans W7`, BOX `Hiragino Sans W4`이고, PRON·TRANS의 `Apple SD Gothic Neo`는 그대로 둔다. 맥 ffmpeg 출력 프레임은 바뀌지 않는다(실측). ASS 파일 바이트는 바뀌므로 "CLI 출력 바이트 불변" 조건에서는 ASS를 제외하거나 이 변경을 먼저 하는 단계로 둔다.
   - JASSUB에는 `defaultFont`로 한글 글꼴(맥 `Apple SD Gothic Neo`)을 준다. CoreText의 한글 대체와 같다.
   - 글꼴은 `fonts[]`로 미리 넘긴다. `availableFonts` 지연 로드는 첫 프레임이 깜빡인다.
   - main은 **필요한 면만** 넘긴다(맥: 히라기노 W4·W7, SD Gothic Regular·Bold). TTC에서 면을 잘라 내는 일은 main(Node, 30줄 정도) 또는 사이드카(결정 7의 `fontTools`)가 한다.
   - 대체 글꼴은 하나뿐이라, 두 글꼴 모두에 없는 글자는 미리보기와 결과가 다를 수 있다고 적는다.
   - Windows(Yu Gothic·Malgun Gothic)도 family 이름(ID 1)이 ASS 이름과 맞는지 따로 확인해야 한다.
4. **4-1 libass 버전 위험**: 이 시험 범위에서 렌더 차이가 없었다(ff444 대비 0.00%, 위치 0px). "근사 표시"나 0.17.5 근처로 고정하는 대안은 필요 없다. 남는 차이(yuv420·x264)는 결과 쪽 성질이라 미리보기에서 맞추지 않는다.
5. **4-1 버전 고정**: `jassub` 2.5.34(2026-11-05 배포). 배포가 잦아 올릴 때마다 이 비교를 다시 돌린다.
6. **4-3 스템**: `new AudioContext({ sampleRate: 44100 })`를 명시한다(기본 48kHz면 리샘플). 실측은 스템 3개 +204~207MB, 디코드 순간 최고 +309MB. 디코드는 하나씩 하고 원본 버퍼는 바로 놓는다.
7. **4-3/8절 단일 스레드**: 실측 프레임당 0.5ms, 끊김 없음. COOP/COEP는 켜지 않는다(확정).
8. **7절 2단계 완료 조건**: "미리보기와 내보낸 프레임 비교"는 위치(경계 상자)와 ff444 기준 픽셀로 판정한다. MP4와 바로 비교하면 yuv420 때문에 박스를 끈 화면에서 최대 22%가 어긋나 보인다.
9. **8절 위험**: "미리보기와 결과의 차이"를 "글꼴 이름·대체 글꼴 설정이 틀리면 크게 다름(실측) — 위 3번으로 해소, Windows는 미확인"으로 바꾼다. "렌더러 메모리"에 JASSUB 글꼴 몫(+65MB, TTC 통째면 +214MB)을 더한다.

## 재지 못한 것

- **Windows**: 범위 밖.
- 영상·오디오를 함께 재생할 때의 렌더 속도, Retina(DPR 2) 실제 창. 측정한 디스플레이가 DPR 1이었다.
- JASSUB 2.5.34에 묶인 libass 커밋 해시.
- 이름을 바꾼 ASS로 만든 **MP4 파일 바이트** 동일 여부. 디코드한 프레임은 모두 같았다.
- 두 글꼴 모두에 없는 글자(이모지 등)의 대체 동작. 루비·곡 정보 카드·카운트다운(2b, 아직 구현 전).
- `decodeAudioData`를 하나씩 해서 최고치가 얼마나 줄어드는지.
- 실제 곡: 규칙상 사용자 가사·음원을 쓰지 않고 직접 만든 시험 가사·사인파만 썼다.

## 재현 방법

모든 코드는 워크트리 `thebooth/thebooth-code-2`(브랜치 `spike/jassub`, 커밋 안 함)에 있다. 중간 산출물(ASS, 원시 프레임, 실행 로그)은 세션 스크래치 폴더에 있었고, 재부팅하면 사라질 수 있다.

1. ASS 생성: `PYTHONPATH=src <venv python> spike/make_ass.py <출력>/ass`. 이름을 고친 사본은 `sed -e 's/^Style: JP,Hiragino Sans,/Style: JP,Hiragino Sans W7,/' -e 's/^Style: BOX,Hiragino Sans,/Style: BOX,Hiragino Sans W4,/'`로 만든다.
2. 기준 프레임: `spike/tools/refs.py <출력>`(ff420 + `video.render` MP4), `spike/tools/ref444.py`.
3. JASSUB 페이지 빌드: `app/`에서 `npx vite build --config spike/vite.config.mjs`.
4. 실행: `SPIKE_PHASE=<csp|fonts|capture|play|memory> [SPIKE_PAGE=csp-current.html] [SPIKE_MEM=<변형>] spike/run.sh <이름>`(`app/spike/main.mjs`). `run.sh` 안의 Electron 경로와 출력 경로는 이번 세션 값이다.
5. 비교: `spike/tools/compare.py`·`runcmp.py`. 면 추출은 `spike/tools/ttcface.py <ttc> <면 번호> <출력>`, name 테이블 확인은 `spike/tools/names.py`.
