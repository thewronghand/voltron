# T3 r2 실행 보고 (executor)

작업 위치: thebooth-code-8, feat/editor-steps (HEAD 7f312e1 그대로, 커밋 안 함). 사라진 기능(받기·원곡 비교·반복·이전 구간)은 지시대로 건드리지 않음.

## 변경 파일 (app/)
- src/renderer/src/features/editor/MakeModal.tsx — 항목 1, 4
- src/renderer/src/features/editor/TastePanel.tsx — 항목 2, 3, 6
- src/renderer/src/features/prepare/ModelDetails.tsx — 항목 5(modelFacts·ModelDetails 삭제, ModelDetailList 유지)
- tests/tastePanel.test.tsx(3건 추가, status 헬퍼를 data-taste-status로), tests/makeFlow.test.tsx(툴팁 설명 연결 단언, RMVPE 3상태), tests/modelDetails.test.tsx(ModelDetails·modelFacts 테스트 → ModelDetailList 테스트로 교체), tests/settingsModal.test.tsx(ModelDetails import 제거), tests/fixtures/uiRender.tsx + tests/uiRender.test.ts(실제 렌더에서 aria-describedby 문구 확인)

## 처리·판단
1. 가라오케 툴팁 아이콘(포커스 받는 span)에 `aria-describedby` → 같은 문구의 `sr-only` span(useId). aria-label("가라오케 모드 설명")은 그대로 두고 설명을 따로 이음. Tooltip의 wrapper describedby와 별개라 열림 여부와 무관하게 읽힘.
2. 결과 플레이어 맨 위에 "m:ss.cc부터 N초"(예: "1:02.00부터 20초", 곡 끝 근처면 남은 길이 "1:28.00부터 12초"). [생성] 전엔 없음. 시간 표기는 기존 formatTime(1/100초)을 그대로 써서 예시 "1:02"보다 ".00"이 붙음.
3. 원곡 Audio `onerror` → 읽기 실패 표시. 곡 길이를 모를 때(prop 0, 메타데이터 없음)만 [생성]을 끄고 "원곡을 읽지 못해 맛보기 시작 위치를 정할 수 없어요." 표시. 곡 길이를 이미 알면(편집기에서 넘어온 길이) [생성]은 그대로 둠 — 사이드카가 원곡을 직접 읽으므로.
4. RMVPE가 목록에 없음: 모델 목록을 받았는데 rmvpe가 없으면 "RMVPE (목록에 없음)", 목록 전(models null)이면 "RMVPE (목록 확인 중)". 둘 다 비활성.
5. modelFacts·ModelDetails는 앱에서 안 쓰므로 삭제, 쓰이지 않게 된 formatSize import도 제거. ModelDetailList(환경 설정 ModelRow가 씀)는 유지하고 테스트를 그쪽으로 바꿈.
6. 상태 영역 `<p role="status">`를 늘 렌더하고 안의 내용(상태 문구·불러오는 중)만 바꿈. 이전엔 상태 span에 aria-label="맛보기 상태"가 있어 낭독 내용을 덮을 수 있었으므로 제거하고 테스트는 data-taste-status로 찾음.

## 동작 변경 (before → after)
- 스크린리더로 가라오케 (i) 아이콘에 포커스하면: "가라오케 모드 설명"만 → "가라오케 모드 설명, 리드 보컬만 빼고 코러스는 남깁니다". 화면 모양은 같음.
- [생성]을 누른 뒤 결과 플레이어: 구간 표시 없음 → 위에 "1:02.00부터 20초" 같은 결과 구간 표시(원곡을 옮겨도 바뀌지 않음).
- 원곡을 읽지 못하고 곡 길이도 모를 때: [생성]이 켜져 있고 0초부터 만들려 함 → [생성] 꺼짐 + "원곡을 읽지 못해 맛보기 시작 위치를 정할 수 없어요."
- 모델 목록에 RMVPE가 아예 없을 때: "RMVPE (목록 확인 중)" → "RMVPE (목록에 없음)". 목록을 받기 전은 그대로.
- 맛보기 상태 줄: 상태가 생길 때 나타나던 영역 → 처음부터 있는(빈) 영역에 내용만 바뀜. 빈 영역 때문에 결과 플레이어 안 세로 간격이 8px 정도 늘 수 있음(실측 안 함).

## 변이 (되돌린 뒤 해당 테스트 실행 → 모두 EXIT 1, 원복 확인)
- aria-describedby 제거 → makeFlow '가라오케 모드 설명은…' 실패
- "(목록에 없음)" 분기 제거 → makeFlow 'RMVPE를 받지 않았거나…' 실패
- noStart(원곡 읽기 실패) 무시 → tastePanel '원곡을 읽지 못하고…' 실패
- 결과 구간 표시 숨김 → tastePanel '결과 플레이어에 결과 구간을…' 실패
- 상태 영역을 내용 있을 때만 렌더 → tastePanel '상태 영역(role=status)은…' 실패
- (항목 5는 삭제라 변이 대상 아님. typecheck·lint가 남은 참조 없음을 확인)

## 빈틈
- 스크린리더(VoiceOver/NVDA)로 실제 낭독은 안 들어 봄. 실제 Electron 렌더에서 아이콘의 aria-describedby가 가리키는 요소 문구까지만 확인.
- 원곡 읽기 실패(onerror)는 가짜 Audio로만 확인. 실제로 어떤 원곡에서 오류가 나는지(영상 원곡 등)는 미확인.
- 빈 상태 영역으로 생기는 간격은 스크린샷으로 보지 않음.

## 게이트 (thebooth-code-8)
- npm run typecheck EXIT=0 / npm run lint EXIT=0 / npm test EXIT=0 (71 files, 768 tests)
- uv run pytest -q EXIT=0 (812 passed, 11 skipped) / uv run ruff check EXIT=0 / uv run mypy src EXIT=0
- 게이트 뒤: align 9개 그대로, write-failures.log 없음, 브랜치 feat/editor-steps(HEAD 7f312e1).
