t3c-r4 이어서. 같은 역할 규칙. 너 혼자 워킹트리를 쓴다(화면 쪽은 네가 끝난 뒤 다른 라운드). 재생 쪽 리뷰 결과 반영:

1. [HIGH] LyricsEditor `reported` 비교 때문에 "건너뛰기"(MakeModal withoutLyrics가 부모 쪽만 CLEAN으로 초기화) 뒤 계속 타이핑해도 dirty가 다시 켜지지 않는다. HEAD는 text·has_lyrics가 바뀌면 다시 알렸다. HEAD와 같은 결과가 되게 고친다(부모 초기화 시 에디터 reported도 맞추는 명령 API, 또는 비교 키에 text 포함+부모 setter 필드 비교). 리뷰가 든 두 시나리오(저장된 가사 있는 곡에서 입력 후 건너뛰기→has_lyrics false 뒤 떠나기 확인·.booth 저장 안내 / 건너뛰기→늦은 단계 실패→설정→다음→가사 수정 시 만들기 버튼 켜짐)를 실제 LyricsEditor를 띄운 회귀 테스트로 고정하고, 되돌리면 빨간불 확인.
2. [LOW] has_lyrics만 바뀔 때 unsaved 변화를 체인에 알리지 않는 문제(MakeModal registration.changed, EditorScreen unsavedNow)도 HEAD처럼 반영.
3. [MEDIUM] mixerEngine onLoopMoved 제거. mix 모드도 원곡 모드처럼 rAF가 다음 프레임에 위치를 갱신(1프레임 허용). useApplyEffect 안에서 동기 setState가 일어나는 경로가 없게. mixer 테스트는 advanceTimersByTime(16) 등으로 시점 변화만 반영.
4. [MEDIUM] useMixer useApplyEffect([adoptedGuideDb])가 내부 ref를 맞추는 것 → 상태로 두거나 저장 흐름에서 읽는 지점에서 비교. useApplyEffect는 외부 시스템에만.
5. [MEDIUM] 저장 대기 외부 저장소: 렌더에서 읽는 플래그는 일반 useState(같은 핸들러 배치), 동기로 읽어야 하는 카운트만 ref. 저장 완료 시 렌더 수가 HEAD보다 늘지 않게.
6. [LOW] 새로 넣은 주석 제거: useMixer 실패 저장소 설명·loadedGuideKey·guideRun 주석, MakeModal onFinished JSDoc 등 이번 리팩터링에서 새로 생긴 설명 주석 전부(외부 제약 설명만 남김).
7. 엔진 생성 실패 저장소(effect에서 mark), MakeModal 숨김 시 useReleaseEffect 안 taste.stop(), signal을 abort 정리에만 쓰는 useAbortableEffect는 그대로 둔다(외부 자원 해제·외부 저장소 기록이라 허용).

검증 typecheck/lint/test EXIT, baseline, 매 커밋 effect 수. 보고: t3c-r5-last.md
