# 테마 색(남색)과 시작 화면 배치

2026-12-08 사용자 지적("채도 낮은 남색은 채도 너무 낮다", "네모난 버튼이 여백없이 가득차게", "목록 ui도 테이블 로우처럼")에서 나왔다. 머지 `3931c2b`(feat/theme-start-refresh).

## 테마 색은 OKLCH 단계로 만든 남색 `#285695`
- 결정: `styles.css` `@theme`의 `--color-brand-50~950`을 색상(hue) 257°, 최대 채도 0.115인 OKLCH 단계로 만든다. 600(주 버튼·배너)은 밝기 0.455로 `#285695`이고, 흰 글자 대비는 7.35:1이다. 앱 아이콘(`build/icon.*`), .booth 파일 아이콘(`build/booth-file.*`), 스플래시 마이크 타일(`main/splash.ts`)도 600을 쓴다.
- 이유: 이전 `#3d526f`(채도 0.055)는 회색에 가까웠다. 같은 색상에서 채도만 올리는 남색, 청록, 초록, 주황, 빨강 다섯 시안을 실제 앱에 입혀 비교했고, 사용자가 남색을 골랐다. 단계마다 밝기는 고정하고 채도만 곡선으로 줄여, 색을 바꿔도 대비가 같은 자리에서 유지된다. 회색(slate)은 그대로 둔다.
- 아이콘 다시 만들기: SVG 색을 바꾼 뒤 `rsvg-convert`로 크기별 PNG를 만든다. icns는 iconset(16·32·128·256·512와 @2x)을 `iconutil -c icns`로 묶는다. ico는 16·24·32·48·64·128·256 PNG를 ICO 머리글로 묶는다(이전과 같은 구성). `icon.png`는 512.

## 시작 화면 왼쪽 띠: 테마색 배너 + 테마색 없는 네모 버튼
- 결정: 맨 위는 `bg-brand-600` 배너에 흰 마이크(lucide `Mic`)·「thebooth」를 6px 간격으로 붙인다. 톱니바퀴는 `IconAction inverse`(흰 아이콘)이다. 그 아래 「새로 만들기」·「열기…」는 같은 `secondary outlined` 버튼에 `rounded-none border-transparent disabled:border-transparent`를 주고, 사이드바 폭에 여백 없이 붙인다.
- 이유: 사용자가 「새로 만들기를 열기처럼 테마색 뺀」이라고 요청했고, 기존 「열기…」는 흰 바탕·회색 글자의 outlined였다. 외곽선은 버튼끼리 붙으면 구분선처럼 보여서 투명하게 했다. 비활성(`busy`)일 때 outlined의 `disabled:border-border-faint`가 되살아나지 않도록 비활성 테두리도 투명하게 덮는다. 테마색은 배너 하나에만 둔다.

## 최근 목록: 표 행, 덮개 대신 행 배경
- 결정: 목록은 카드가 아니라 꽉 찬 행이다. 행 사이 여백·구분선·외곽선이 없다. 한 줄에 제목(· 가수), 폴더, 연 시각을 둔다. 열 몫은 제목 `flex-[3]`, 폴더 `flex-[2]`(둘 다 basis 0), 날짜 `w-36 whitespace-nowrap`이다. 마우스를 올리면 행 배경만 brand-50이 된다(전에는 블러 덮개와 「이 프로젝트 편집하기」 글자). 파일이 없는 행의 「목록에서 빼기」는 행 오른쪽 여백(`pr-14`) 위에 절대 배치해 열 정렬을 유지한다.
- 이유: 가장 좁은 창(720)에서 폴더가 고정 비율을 먼저 가져가면 제목이 2~3글자만 남았다. 날짜 폭을 고정해야 행마다 열이 어긋나지 않고, 글꼴이 다른 Windows에서도 줄이 바뀌지 않는다.
- 관련 코드: `app/src/renderer/src/features/start/StartScreen.tsx`(`SIDE_ACTION`), `app/src/renderer/src/features/songs/IconAction.tsx`(`inverse`). 테스트: `app/tests/startScreen.test.tsx`의 사이드바·행 계약.
