# TUI 테마

2026-12-22 사용자 요청("올리고, 설정에서 TUI 테마 켤 수 있게")에서 나왔다. @thewrong/ui 0.12.0의 `terminal` 테마를 쓴다.

## 화면 색은 Tailwind 팔레트 변수를 덮어 바꾼다
- 결정: 앱 코드의 `slate-*`·`brand-*`·`rose-*` 클래스는 그대로 두고, `terminal.css`가 `:root[data-theme='terminal']`에서 그 변수의 밝기 순서를 뒤집는다. 바탕 흰색은 글자 흰색과 뜻이 달라 `bg-surface`로 나눴다.
- 이유: 색 클래스가 약 390곳이다. 모두 시맨틱 토큰으로 바꾸면 기본 테마의 색까지 바뀔 수 있다.
- `stage` 클래스: 기본 테마에서도 어두운 영역(연습 화면·영상 미리보기·시작 화면 배너·앱 아이콘)에 붙인다. 이 안에서는 brand 순서를 뒤집지 않는다.

## 켜고 끄는 값은 localStorage에 둔다
- 결정: `<html>`의 `data-theme`·`dark`를 첫 렌더 전에 붙인다. 메인 프로세스의 `settings.json`에는 넣지 않는다.
- 이유: IPC 응답을 기다리면 밝은 화면이 먼저 번쩍인다.

## 밝은 TUI와 어두운 TUI를 따로 고른다
- 결정: 테마 선택은 「기본」·「TUI 밝게」·「TUI 어둡게」 세 개다. 둘 다 `data-theme='terminal'`이고 `dark` 클래스로 나눈다. OS 설정은 따르지 않는다.
- 이유: 처음엔 어두운 것만 넣었고, 사용자가 밝은 것도 원했다(2026-12-22).
- 연습 화면과 영상 미리보기는 밝은 TUI에서도 어둡다. 기본 테마와 같다.

## PC 앱만
- 폰 앱에는 설정 화면이 없어 넣지 않았다.

## 아이콘만 있는 버튼은 대괄호를 뺀다
- 이유: `[ ]`가 붙으면 버튼이 넓어져 최근 목록의 글자와 겹쳤다(`icon-only`).

## 영상 색은 바꾸지 않는다
- 비주얼라이저 색(`live/palette.ts`)은 내보낸 영상과 같아야 한다.

## 아이콘은 한 곳에서 등록하고 도트 그림은 생성한다
2026-12-23 @thewrong/ui 0.14.0 적용에서 정했다.
- 결정: `ICONS`에 있는 아이콘은 `<Icon name>`으로, 없는 것은 `components/icons.ts`에서 `createIcon`으로 등록해 쓴다. 다른 곳에서 `lucide-react`를 직접 불러오면 TUI에서도 선 그림으로 남는다.
- 도트 그림 원본은 `app/scripts/terminal-icons.mjs`다. 고친 뒤 `pnpm run icons`로 `terminal-icons.css`를 다시 만든다. 등록한 아이콘에 그림이 없거나 CSS가 원본과 다르면 `terminalIcons.test.tsx`가 실패한다.
- `Trash2`는 `trash`, `Share2`는 `share`를 쓴다. 기본 테마 그림은 전과 같다.

## 편집기 상태 표시는 TUI에서만 네모다
- 결정: 완료는 초록 네모에 도트 체크, 다시 필요·저장 안 됨은 주황 네모다(`status-badge`). 기본 테마는 원 그대로다.

## 슬라이더 손잡이 폭에 맞춘 여백은 TUI에서 따로 준다
- 이유: TUI 손잡이는 10px, 기본은 16px다. `--slider-thumb-width`는 슬라이더 안에서만 읽혀, 맛보기 구간 막대(`taste-range`)는 여백을 5px로 직접 덮는다.
