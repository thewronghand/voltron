# 스크린 리더 알림 범위

## 모델 받기는 시작·완료·취소만 알린다
- 결정: 모델 받기는 시작·완료·취소만 live region으로 알리고 진행률 숫자는 항목 안에만 표시한다. live region은 늘 마운트해 두고 문구만 바꾼다. 같은 문구를 다시 알릴 때는 한 번 비운 뒤 `ANNOUNCE_DELAY_MS` 뒤에 넣는다.
- 이유: 새로 마운트되며 문구가 함께 들어오면 읽히지 않을 수 있고, 같은 문구를 다시 넣으면 바뀐 게 없어 읽히지 않는다(외부 제약, 코드 주석).
- 관련 코드: `app/src/renderer/src/features/prepare/useModelInstalls.tsx` `announce`, `app/src/renderer/src/features/editor/makeSettings.tsx`.

## 환경 설정 모델 줄은 사용자가 누른 삭제·요청만 알린다
- 결정: 회전 표시는 aria-hidden이라 문구로 알린다. 행마다 live region을 늘 마운트해 두고, 사용자가 누른 삭제·요청만 알린다. 목록 재확인 등 "상태 확인 중"은 알리지 않는다.
- 이유: "상태 확인 중"을 알리면 모든 행이 한꺼번에 알리게 된다.
- 관련 코드: `app/src/renderer/src/features/prepare/ModelRow.tsx` `ModelRow`.

## 맛보기 상태 영역은 단계 변화만 둔다
- 결정: 맛보기의 role=status에는 단계 변화만 두고 진행률은 status 밖에 둔다(가상 커서로는 읽힌다). 상태 영역은 늘 두고 내용만 바꾸며, 비었을 때는 여백도 없앤다.
- 이유: 진행률은 자주 바뀌어 낭독이 잦다. 새로 생기는 live region은 읽히지 않을 수 있다.
- 관련 코드: `app/src/renderer/src/features/editor/TastePanel.tsx` `TastePanel`.

## 루비 처리 체크박스는 툴팁 문구를 직접 잇는다
- 결정: 루비 처리 체크박스의 설명은 툴팁의 aria-describedby에 맡기지 않고 같은 문구를 체크박스에 직접 잇는다.
- 이유: 툴팁의 aria-describedby는 바깥 wrapper에 붙어 포커스 요소에서 읽히지 않는다(외부 제약, 코드 주석).
- 관련 코드: `app/src/renderer/src/features/songs/LyricsEditor.tsx`.

## 반복되는 버튼·여러 탐색 바에는 구분되는 이름을 준다
- 결정: 아이콘 버튼은 목록처럼 반복될 때 긴 접근 가능한 이름(예: "htdemucs 삭제")을 따로 받는다. 탐색 바는 접근 가능한 이름을 받는다.
- 이유: 같은 버튼이 반복되거나 한 화면에 탐색 바가 여럿일 때 스크린 리더가 구분할 수 있게.
- 관련 코드: `app/src/renderer/src/features/songs/IconAction.tsx` `IconAction`(`ariaLabel`), `app/src/renderer/src/features/editor/SeekBar.tsx` `SeekBar`(`label`).
