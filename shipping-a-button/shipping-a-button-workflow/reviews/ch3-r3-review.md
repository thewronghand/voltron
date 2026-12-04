# 3장 리뷰 3라운드 (변경분 bdcd41d..ec35f1c, 2026-12-05)

범위: `.dockerignore`, README, docs/chapters/03-maintenance.md, docs/architecture/chapter-3.md (코드 변경 없음). reviewer 에이전트, 원시 측정값과 대조.

판정: **PASS** (CRITICAL 0 / HIGH 0, MEDIUM 4 / LOW 4)

- M-1 각주 ¹⁸ 메모리 증가분 +0.66 → +0.67 GiB (반올림 오류)
- M-2 parity 통과 주장(`globalErrorChunk` 포함)과 실제로 돌린 도구 커밋(27d8791) 불일치, 원시 로그 없음 → ec35f1c 재배포·parity로 해결(`measurements/ch3/final-parity/`)
- M-3 storybook-static이 "모든 이미지"에 들어갔다는 서술 → 실제로는 runtime 단계 이미지 6개
- M-4 1라운드 LOW 건수 산수 불일치
- L-1 "92 s" → 원시값은 90–95 s
- L-2 "이후 커밋은 문서·tools·린트 설정만" 문장에 `.dockerignore` 누락
- L-3 "정적 빌드는 어떤 이미지에도 없다"가 측정 당시와 모순
- L-4 `.dockerignore` 규칙 자체는 올바름 (지적 없음)

## 처리
- 최종 재배포(ec35f1c, up.sh EXIT 0, 2분 9.5초) + parity 콜드·웜 모두 256 / +22 PASS, EXIT 0. storybook-static 제외 후 runtime 이미지 377 → 367 MB.
- M-1~M-4, L-1~L-3 문서 수정: `46a1a2f` (문서만, 배포 이미지 영향 없음).
