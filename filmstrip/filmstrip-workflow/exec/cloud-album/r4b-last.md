세 배치 비교 데모를 추가했습니다. `/?mosaicDemo=30`에서 기본값은 bento이며, 상단 전환 버튼이나 `&layout=justified`, `&layout=collage`로 바꿀 수 있습니다. 실제 앨범 배치는 변경하지 않았습니다.

단위 테스트에서 같은 사진 30장과 **컨테이너 폭 1360px**을 사용한 계산 결과입니다.

| 방식 | 전체 높이 | 채움률 | 최소/최대 칸 면적비 |
|---|---:|---:|---:|
| bento | 7,564px | 77.5% | 31.7% |
| justified | 3,553px | 93.1% | 11.0% |
| collage | 4,081px | 98.5% | 14.0% |

collage는 순서를 유지한 5~7장 블록을 만들고, 가능한 이진 분할 위치와 좌우·상하 방향을 열거합니다. 점수는 블록 높이와 `폭 × 0.6`의 차이, 높이 범위 이탈, 블록 내 최소/최대 면적비가 0.15 미만인 경우의 벌점을 합산합니다. 간격 계산에는 각 하위 트리의 `W = R × H + K × gap` 관계를 사용합니다. 테스트에서 사진 비율, 4px 간격, 블록 채움과 결정성을 확인했습니다.

justified는 Flickr `justified-layout` **4.1.0**을 사용합니다. 패키지 `package.json`은 **ISC**, 동봉 `LICENSE`와 README는 **MIT**로 표기되어 있습니다. 라이브러리가 행을 고른 뒤 원본 비율과 간격으로 좌표를 다시 계산해 극단적인 비율에서도 자르거나 늘리지 않도록 했습니다.

변경 파일은 [MosaicDemo.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/MosaicDemo.tsx), [layouts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/layouts), [layout-comparison.test.ts](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/lib/__tests__/layout-comparison.test.ts), [package.json](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/package.json), [pnpm-lock.yaml](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/pnpm-lock.yaml)입니다.

브라우저 제어 호스트와 Chrome 접근이 허용되지 않아 1440px·375px 화면은 직접 관찰하지 못했습니다. 위 수치는 실측이 아닌 계산 결과입니다. 프로덕션 JS에는 데모 구현과 라이브러리 표식이 발견되지 않았지만, r3에서 이미 전역 CSS에 넣은 데모 선택자는 CSS 번들에 남아 있습니다.

검증 결과:

- `pnpm typecheck`: EXIT=0
- `pnpm lint`: EXIT=0
- `pnpm test`: EXIT=0, 21개 파일·102개 테스트
- `pnpm build`: EXIT=0
- `rg -n "mosaicDemo|justified-layout" .next/static`: 일치 없음, EXIT=1
- 두 데모 URL의 HTTP 응답: 200. 커밋하지 않았습니다.