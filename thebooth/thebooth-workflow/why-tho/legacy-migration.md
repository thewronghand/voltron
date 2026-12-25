# 이전 곡 옮기기

프로젝트 파일(.booth)이 생기기 전 보관함에 만든 곡을 .booth로 옮기는 흐름.

## 쓰기 차단이 나면 남은 곡을 시도하지 않고 바로 멈춘다
- 결정: 곡마다 `POST /projects/migrate`를 순서대로 부르고 곡별 실패는 모아 끝에 보인다. 다만 쓰기 차단(write_blocked, Windows 랜섬웨어 방지 등)이 나면 바로 멈추고 안내와 함께 위치 바꾸기를 권한다.
- 이유: 쓰기 차단이면 나머지 곡도 같은 이유로 실패한다.
- 관련 코드: `app/src/renderer/src/features/start/useLegacySongs.ts` `useLegacySongs`.
