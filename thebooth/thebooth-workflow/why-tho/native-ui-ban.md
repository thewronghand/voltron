# 네이티브 조작부 금지(렌더러 UI는 `@thewrong/ui`만)

## 렌더러에서 네이티브 HTML 조작부와 `title` 툴팁을 쓰지 않는다
- 결정: `app/src/renderer`에서 `<button>`·`<input>`·`<select>`·`<textarea>`·`<progress>`·`<details>`·`<dialog>`·`<a>` 등을 직접 쓰지 않고 `@thewrong/ui` 부품만 쓴다. ESLint `NATIVE_UI_SYNTAX`(`app/eslint.config.js`)가 오류로 막고, 예외 파일은 두지 않는다.
- 이유: 네이티브 요소는 OS·브라우저 기본 모양과 동작이 그대로 나온다. 같은 화면에 숫자칸 스핀 버튼, 늦게 뜨는 OS 툴팁, 앱과 다른 포커스 테두리가 섞인다. 하나씩 고치면 새 화면에서 다시 들어오므로 린트로 막는다.
- 관련 코드: `app/eslint.config.js` `NATIVE_UI`·`NATIVE_UI_SYNTAX`.

## 맞는 부품이 없으면 앱에서 우회하지 않고 라이브러리에 먼저 추가한다
- 결정: 앱에 예외(파일 단위 제외, 주석)를 두지 않는다. 필요한 부품은 `@thewrong/ui`에 추가·배포한 뒤 쓴다.
- 이유: 예외가 하나 생기면 규칙이 "되도록"이 된다. 0.9.0의 `UnstyledButton`(타임라인 블록·손잡이·미니맵처럼 모양을 앱이 정하는 조작부)과 `EditableText`(눌러서 고치는 글자)가 이 방식으로 들어왔다.

## 좌표로만 조작하는 요소는 대상이 아니다
- 결정: `role`과 포인터 좌표로 직접 만든 요소(타임라인 줄, 패널 경계선 `role="separator"`)는 그대로 둔다. `<div>`·`<span>`은 금지 목록에 없다.
- 이유: OS 기본 모양이 나오지 않고, 라이브러리에 같은 조작 방식의 부품을 두는 것이 이 앱 하나에만 쓰인다.
