# 루비 확인 단계·루비 미리보기·사용법 애니메이션

## 루비 확인 단계에서는 "건너뛰기"를 숨긴다
- 결정: 만들기 모달의 루비 확인 단계에서는 가사 없이 만들기 버튼을 보이지 않는다.
- 이유: "루비 확인 건너뛰기"로 읽히지만 실제로는 가사 없이 만들기다. 가사를 빼려면 이전 단계로 간다.
- 관련 코드: `app/src/renderer/src/features/editor/MakeModal.tsx` 푸터, `app/tests/makeFlow.test.tsx`.

## 루비 처리는 옵트인이다
- 결정: 루비 처리 체크박스는 기본 꺼짐이다.
- 이유: 나무위키처럼 한자 뒤에 읽기가 섞인 가사를 붙였을 때만 필요하다.
- 관련 코드: `app/src/renderer/src/features/songs/LyricsEditor.tsx`.

## 루비에는 확정 단계가 없다
- 결정: 지금 보이는 값(서버 추정 + 사용자가 고친 곳)을 그대로 저장·결과에 쓴다. 사용자가 고친 묶음 기록은 불확실 점선을 떼는 데만 쓰고 저장하지 않으며, 가사를 다시 나누면 비운다.
- 이유: 저장 형식은 블록별로 고른 경계뿐이고 확정 여부는 예전에도 저장하지 않았다. 읽기 형식이 바뀌지 않는다.
- 관련 코드: `LyricsEditor.tsx`(`editedGroups`), `app/src/renderer/src/features/songs/lyricsEditorLogic.ts`, `app/src/renderer/src/features/songs/RubyPreview.tsx`.

## 다시 나누는 동안에도 마지막 형식을 기억한다
- 결정: 가사를 다시 나누는 동안(parsed=null)에도 마지막 형식을 기억해 루비 처리 체크박스를 계속 보인다.
- 이유: 체크박스가 사라져 포커스를 잃지 않게.
- 관련 코드: `LyricsEditor.tsx`.

## 불확실 점선은 대비를 일부러 낮춘다
- 결정: 서버 추정이 불확실한 한자 묶음의 가나에 slate-400(흰 배경에서 약 2.4:1) 1px 점선 밑줄을 긋는다. 경고색·굵은 선은 쓰지 않는다.
- 이유: 참고 표시다.
- 관련 코드: `RubyPreview.tsx` `UNCERTAIN_CLASS_NAME`, `app/tests/uiMigration.test.tsx`.

## 모든 가나에 점선 테두리를 두고 색만 바꾼다
- 결정: 확실한 묶음을 포함한 모든 가나에 같은 점선 테두리 클래스를 두고, 색만 투명 ↔ slate-400으로 바꾼다.
- 이유: 점선을 붙였다 떼면 버튼 높이가 1px 바뀌어 줄이 흔들린다.
- 관련 코드: `RubyPreview.tsx` `KANA_BORDER_CLASS_NAME`, `CERTAIN_CLASS_NAME`.

## 사용법 애니메이션은 3회만 돌고 멈추며 조작 버튼을 둔다
- 결정: 루비 사용법 애니메이션은 3회(`RUBY_HOWTO_ROUNDS`) 돌고 누르기 전 장면에서 멈춘다. 버튼으로 일시정지·재생·다시 보기를 한다. 세 애니메이션(커서·누르기 전·누른 뒤)의 길이·반복 횟수는 같아야 한다(테스트가 지킨다).
- 이유: 움직임이 5초를 넘는다(WCAG 2.2.2). 커서 애니메이션의 끝을 전체 끝으로 본다.
- 관련 코드: `app/src/renderer/src/features/songs/RubyHowTo.tsx` `MOTION`·`CONTROL`, `app/tests/uiMigration.test.tsx`.

## 끝나면 애니메이션 클래스를 빼고, 다시 보기는 SVG를 새로 그린다
- 결정: 끝나면 애니메이션 클래스를 빼 기본 장면에 멈춘다. 다시 보기는 key로 SVG를 새로 그려 처음부터 돌린다.
- 이유: 클래스를 남겨 두면 display:none(만들기 모달의 보관 div·숨긴 단계)을 거쳐 다시 보일 때 처음부터 다시 3회 도는데, 버튼은 "다시 보기"라 멈출 수 없다.
- 관련 코드: `RubyHowTo.tsx` `RubyHowTo`(`round`, `motion`).

## 모션을 줄이면 조작 버튼도 숨긴다
- 결정: prefers-reduced-motion이면 애니메이션을 끄고 누르기 전 장면에서 멈추며, 조작 버튼을 보이지 않는다.
- 이유: 처음부터 멈춰 있다.
- 관련 코드: `RubyHowTo.tsx`.
