# T3 r1 실행 보고 — 음원 처리 모달 (executor)

작업 위치: thebooth-code-8, 브랜치 feat/editor-steps (HEAD 84883de 그대로, 커밋 안 함)

## 변경 파일
- app/src/renderer/src/features/editor/MakeModal.tsx — 스테퍼 제거, "보컬 분리"/"음높이 추출" 섹션(각 "모델" 드롭다운), 가라오케 툴팁, 설명 카드·접기 제거, 푸터 `border-t border-slate-200 px-5 py-4`, onModelsChanged prop 제거
- app/src/renderer/src/features/editor/TastePanel.tsx — 맛보기 재작성(원곡 플레이어 + 20초 바 + [생성] + 결과 플레이어). 접기·모델 체크박스·받기·반복·시작 위치 입력·이전 구간 버튼 제거
- app/src/renderer/src/features/editor/tastePlayer.ts — `seek` 이벤트 추가(결과 플레이어 탐색)
- app/src/renderer/src/features/editor/SeekBar.tsx — 선택 prop `label`(기본 "재생 위치") 추가. 한 화면에 탐색 바 2개라 접근 가능한 이름 구분
- app/src/renderer/src/features/editor/EditorScreen.tsx — 가사 편집 모달 푸터 `border-t border-slate-200 px-5 py-4`, 본문을 `space-y-5 px-5 pb-5`로 감쌈
- app/src/renderer/src/features/editor/EditorContainer.tsx — MakeModal에 넘기던 onModelsChanged·refreshModels 구조분해 제거
- app/src/renderer/src/features/prepare/modelDisplay.ts — `MODEL_SUMMARIES`(모델별 한 줄 설명, 한 곳), `FCPE_SIZE`(43MB), `modelOption()`(이름+미설치 표시/오른쪽 용량/아래 한 줄 설명)
- 테스트: tests/tastePanel.test.tsx(재작성), tests/makeFlow.test.tsx(describe '음원 처리(설정) 화면' 8건 추가, mount에 models 인자), tests/tastePlayer.test.ts(seek 2건), tests/editorFlow.test.tsx(가사 편집 모달 푸터·여백 단언), tests/fixtures/uiRender.tsx + tests/uiRender.test.ts(실제 Electron 렌더 검사 추가)

## 판단 사항
1. 한 줄 설명 데이터 위치: manifest가 아니라 프런트 `modelDisplay.ts`의 `MODEL_SUMMARIES` 한 곳. FCPE는 manifest에 없어서(기존에도 FCPE_HINT가 프런트에 있었음) 백엔드 스키마를 바꾸지 않는 쪽을 택함. 목록에 없는 모델은 manifest description으로 폴백. 문구:
   - htdemucs: 보컬 전체를 빼는 기본 모델. 빠르고 가벼워 독창 위주 곡에 무난
   - melband-roformer: 보컬 전체를 더 깨끗하게 빼는 모델. MR에 남는 보컬이 거슬리는 곡에 적합
   - melband-roformer-karaoke: 리드 보컬만 빼는 가라오케 모델. 코러스/화음이 많은 곡에 적합 (피드백 예시 그대로)
   - FCPE: 기본 추출기. 가볍고 빠르지만 쉬는 구간의 잔향도 음으로 잡을 수 있음
   - RMVPE: 쉬는 구간을 음으로 잘못 잡는 일이 적은 추출기. 아주 짙은 잔향에는 불리
2. 드롭다운 표현: @thewrong/ui `SelectOption`의 `label`(모델명) / `trailing`(용량, 이름 오른쪽) / `description`(아래 한 줄)을 그대로 씀. 닫힌 트리거에는 이름만 보인다(라이브러리 동작).
3. FCPE 용량은 기획 결정 기록의 "torchfcpe 동봉본 43MB"를 상수로 둠(실측 아님).
4. 툴팁: `Tooltip`(floating-ui, hover/focus, role=tooltip) + `tabIndex=0`·`role="img"`·`aria-label="가라오케 모드 설명"`인 Info 아이콘. 지시서의 "팝오버"는 클릭형 `Popover`가 아니라 이 hover/focus 툴팁으로 해석함.
5. 맛보기 구조:
   - 원곡 플레이어는 `HTMLAudioElement`로 원곡 전체(`api.audioUrl(id,'mix')`, 기존 메타데이터 읽기와 같은 경로)를 튼다. 결과 플레이어는 기존 TasteEngine + tastePlayer 상태 기계를 그대로 쓴다. 새 백엔드 API는 없음.
   - 시작 위치 = 원곡 재생 위치의 초 내림. 20초 바는 `tasteWindow(start, duration)`로 left = start/길이, width = min(20, 길이−start)/길이(%). 곡 끝에서는 바 폭이 줄어든다(바를 왼쪽으로 밀지 않음 — "재생 위치 점 위" 유지). 곡 끝 5초 안쪽이면 [생성] 꺼짐 + "곡 끝에서 5초 이상 앞에서 시작해 주세요."
   - 결과 플레이어가 가리키는 구간은 마지막 [생성] 구간이다. 원곡을 재생하며 재생 위치가 움직여도 결과 플레이어는 리셋되지 않는다.
   - 결과 플레이어는 [생성] 전에는 저장된 결과가 있어도 꺼져 있다(지시서 "처음엔 비활성" 문자 그대로). 같은 구간·모델 결과가 저장돼 있으면 [생성]이 사이드카 캐시(job_id null)로 바로 켠다.
   - 결과 플레이어는 위 드롭다운에서 고른 모델의 결과만 가리킨다. 모델을 바꾸면 그 모델 결과가 없을 때 꺼진다("이 구간을 지금 고른 모델로 만든 결과가 없어요.").
   - 결과 플레이어에 MR/보컬 라디오는 남겼다(지시서에 없지만 분리 결과를 듣는 데 필요하다고 판단). 원곡 선택지는 원곡 플레이어가 대신하므로 뺐다.
   - 두 플레이어는 서로 배타: 결과를 틀면 원곡이 멈추고, 원곡을 틀면 결과가 멈춘다. 모달을 숨기거나 만들기를 누르면 둘 다 멈춘다.
6. 음높이 섹션: 기존 "음높이 추출기는 멜로디 가이드 음표를 만들 때 써요." 안내문은 뺐다(접지 않는 섹션 + 한 줄 설명으로 대체). RMVPE 미설치면 "RMVPE (미설치)" 비활성, 모델 목록 전이면 "(목록 확인 중)" 비활성.
7. 맛보기 안 "받기" 버튼 제거: 드롭다운이 미설치 모델을 끄므로 맛보기에서 따로 받을 일이 가라오케 체크(미설치일 때)뿐이고, 그 경우 기존 "필요한 모델: … [환경 설정]" 안내가 그대로 뜬다. 그래서 MakeModal의 onModelsChanged prop과 EditorContainer 전달도 없앴다.
8. 가사 편집 모달(EditorScreen) 본문에 `px-5 pb-5` 래퍼를 추가했다 — 좌우 여백도 MakeModal과 같아진다(가사 편집기 카드가 모달 가장자리에 붙어 있던 것이 떨어짐).

## 사용자에게 보이는 동작 변경 (before → after)
- 만들기/다시 만들기 모달을 열면: 상단 "설정 · 가사(선택) · 만들기" 스테퍼 → 없음. [다음]으로 가사 단계, 가사 단계 [이전]으로 설정 복귀는 그대로.
- 분리 모델 드롭다운: 라벨 "분리 모델", 항목 "htdemucs"(미설치면 "(미설치)") → 섹션 제목 "보컬 분리" + 라벨 "모델", 항목 "htdemucs ··· 84MB" + 아래 한 줄 설명.
- 드롭다운 아래 설명 카드("…모델이에요 (1.7GB · 속도 가장 느림)" + 접힌 "자세히")와 "가라오케 모드는 리드 보컬만 빼고 코러스는 남깁니다." 본문 → 없음. 가라오케 체크박스 옆 (i) 아이콘에 마우스를 올리거나 Tab으로 포커스하면 "리드 보컬만 빼고 코러스는 남깁니다" 툴팁.
- 음높이: 접힌 "고급 · 음높이 추출기" 라디오(FCPE/RMVPE) + 설명 + "자세히" → 펼친 섹션 "음높이 추출" + "모델" 드롭다운(FCPE 43MB / RMVPE 용량, 각 한 줄 설명).
- 맛보기: 접힌 "맛보기 · 구간을 분리해 들어 보기"(시작 위치 텍스트 입력, 맛볼 모델 체크박스 여러 개, 모델별 받기, [맛보기], 모델·듣기(MR/보컬/원곡) 라디오, ▶/⏸, 반복, 이전 구간 버튼, 숨긴 결과 안내) → 펼친 "맛보기" 섹션: [▶ 원곡] + 원곡 진행 바(위에 노란 "여기서부터 20초" 바) + 시간 + [생성](작업 중엔 [맛보기 취소]), 그 아래 "여기서부터 20초: a ~ b" 문구, 그 아래 결과 플레이어(▶/⏸ + 진행 바 + 시간 + MR/보컬)와 상태(대기/진행 n%/완료/취소됨/실패).
- 맛보기를 여러 모델로 한 번에 돌리던 기능 → 위에서 고른 모델 하나로만. 다른 모델을 맛보려면 드롭다운을 바꾸고 [생성].
- 맛보기 반복 재생 토글, 이전 구간 결과 바로가기 버튼, 맛보기 안 모델 받기 버튼 → 없음.
- 열 때: 맛보기가 접혀 있는 동안 아무 요청도 안 하던 것 → 모달을 열면 바로 맛보기 결과 목록 요청 + 원곡 메타데이터 로드(원곡 오디오 요소 생성).
- 모달 푸터 구분선: 글자색(진한 회색)으로 그려져 굵어 보임 → slate-200(다른 모달과 같은 색). 만들기 모달·가사 편집 모달 둘 다. 가사 편집 모달 본문은 좌우·아래 20px 여백이 생김.

## 테스트·변이
추가·갱신한 단언: 스테퍼 없음(설정→가사→설정 흐름 유지 포함), 드롭다운 항목 정확값(이름·용량·한 줄 설명·미설치 비활성·manifest 폴백), 선택이 TastePanel selectedModel과 만들기 요청(onUpdate)에 반영, 가라오케 툴팁 내용·tabIndex, 음높이 드롭다운 항목·선택이 onUpdate의 pitch_extractor에 반영, RMVPE 미설치/목록 전 비활성, 맛보기 펼침, 원곡 플레이어 재생·일시정지·탐색(재생 중 탐색 후 이어 재생), 20초 바 위치·곡 끝 폭 클램프·길이 모름이면 없음, [생성] 전 결과 플레이어 비활성 → 완료 후 활성, 캐시 결과 즉시 활성, 모델 전환 시 결과 필터, 곡 끝 5초 [생성] 비활성, 두 플레이어 배타, 결과 탐색(재생 중/멈춤), 실패·재시도·취소·응답 전 취소, stopToken/active로 둘 다 정지, 메타데이터 기본 위치, 푸터 클래스(두 모달), seek 상태 기계.
실제 Electron 렌더(uiRender, 폭 720/1000/1100): 만들기 모달 푸터 border-top 색 = `border-slate-200` 프로브 색, 스테퍼 없음, 20초 바가 30/300초 thumb 중심에서 1px 안쪽으로 시작·폭 오차 1px 이하·진행 바 위쪽, 가라오케 아이콘 tabIndex 0 + hover 시 툴팁 문구.

변이(수정을 되돌리거나 망가뜨린 뒤 해당 테스트 실행 → 모두 EXIT 1, 이후 원복 확인):
- MakeModal 푸터 `border-slate-200` 제거 → makeFlow '푸터 구분선…' 실패
- EditorScreen 푸터 색 제거 → editorFlow '가사 탭의 편집 Modal…' 실패
- EditorScreen 본문 `px-5 pb-5` 제거 → 같은 테스트 실패
- tasteWindow 곡 끝 클램프 제거 → '20초 바는…' 실패
- validFor 모델 필터 제거 → '[생성]은 위에서 고른 모델과…' 실패
- 결과 구간 초기값을 시작 위치로(생성 전 활성) → '같은 구간·모델의 저장된 결과는…' 실패
- 결과 재생 시 원곡 정지 제거 → '결과를 틀면 원곡이 멈추고…' 실패
- tastePlayer seek(idle) 무시 → tastePlayer seek 테스트 + '결과 플레이어는 탐색 위치에서…' 실패
- 음높이 onChange 무시 → '음높이 추출은…' 실패
- Stepper 다시 넣기 → makeFlow 다수 실패(import 없음으로 전부 깨짐 — 정밀한 변이는 아님)
- modelOption trailing(용량) 제거 → 드롭다운 두 테스트 실패
- 툴팁 아이콘 tabIndex 제거 → '가라오케 모드 설명은…키보드로 닿는다' 실패

## 빈틈·TODO (실제 앱에서 확인 못 한 것)
- 실제 앱(사이드카 + 실제 음원)에서 원곡 플레이어 재생·탐색, [생성] → 결과 재생을 띄워 보지 않았다. 테스트는 가짜 Audio/AudioContext와 실제 Electron 렌더(사이드카 없는 고정 데이터)만.
- 원곡이 영상(mp4 등)인 곡에서 `audio?kind=mix`를 HTMLAudioElement로 재생·Range 탐색이 되는지 미확인(기존엔 메타데이터 읽기에만 썼다).
- 툴팁 키보드 포커스로 뜨는 것은 단위 테스트로 tabIndex만, 실제 렌더는 hover로만 확인(숨긴 창에서 focus-visible을 재현 못 함). floating-ui useFocus 동작에 기댄다.
- 드롭다운 열린 상태(항목 두 줄·오른쪽 용량)의 실제 모양은 스크린샷으로 보지 않았다.
- Windows에서 푸터 선·20초 바 정렬 미확인(macOS Electron만).
- `features/prepare/ModelDetails.tsx`의 `ModelDetails`·`modelFacts`는 이제 앱에서 안 쓴다(테스트 modelDetails.test.tsx만 사용). 손대지 않고 남김 — 정리할지 판단 필요.
- tastePlayer의 원곡 구간(source) 듣기·반복 로직과 api.tasteSource는 UI에서 더 이상 쓰지 않지만 상태 기계·엔진은 그대로 둠.

## 게이트 (thebooth-code-8)
- cd app && npm run typecheck → EXIT=0
- cd app && npm run lint → EXIT=0
- cd app && npm test → EXIT=0 (Test Files 71, Tests 765 통과)
- uv run pytest -q → EXIT=0 (812 passed, 11 skipped)
- uv run ruff check → EXIT=0
- uv run mypy src → EXIT=0
게이트 뒤: ~/Library/Logs/thebooth/align 파일 수 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD 84883de, 변경은 작업 트리에만).
