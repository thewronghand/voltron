t3b-r5 이어서. 같은 역할 규칙. T3c r5가 끝난 워킹트리 위에서 너 혼자 쓴다(t3c-r5-last.md 먼저). 화면 쪽 리뷰 결과 반영:

1. [HIGH] drain이 새 편집기 커밋 전에 다음 열기를 시작해, 방금 떠난 편집기 A의 떠나기 확인 체인·project 손잡이를 상대로 다시 묻는다(A 확인창이 잠깐 뜨고 C가 사라지거나, A 저장 질문이 다시 뜸). HEAD는 B 커밋 뒤(A 정리 뒤)에 꺼냈다. 이전 편집기의 등록 해제가 끝날 때까지 drain을 막힘으로 보고, 해제 알림 쪽에서 drain하는 방식(리뷰 권장 b)으로 고친다. 회귀 테스트: dirty 편집기 A에서 B를 여는 중 C가 대기열에 들어가고 '저장 안 함'을 고르면 C의 확인이 A를 대상으로 하지 않고 C가 열린다 — 하네스가 자식 마운트/언마운트를 흉내 내지 못하면 leaveGuards 등록·해제를 실제로 거치는 테스트로. 되돌리면 빨간불.
2. 같은 틈에 연달아 온 열기 요청: HEAD와 같은 결과로 되돌린다(첫 열기가 진행 중이면 두 번째는 HEAD처럼 버려지거나 blocked). 즉 마지막에 열린 파일이 HEAD와 같아야 한다. 테스트로 고정.
3. [MEDIUM] 이번 리팩터링에서 새로 넣은 설명 주석 전부 제거(App createApiCache·folderGateOf JSDoc, songIdRef·firstMakes·queuedOpensRef 주석, EditorScreen useNotifiedState·unsavedNow JSDoc, EditorContainer, useSongController, sidecarContext, useProjectOpen 등). 원래 있던 주석은 이번엔 그대로(주석 정리는 다음 태스크).
4. [LOW] 정리 패턴: cancelConfirmation 해제를 MakeModal·ExportModal·EditorScreen 중 매 커밋 비용이 늘지 않는 한 같은 패턴으로 맞춘다(EditorScreen은 재생 hot path라 latest ref 추가 금지).

검증 typecheck/lint/test EXIT, baseline, 매 커밋 effect 수. 보고: t3b-r6-last.md
