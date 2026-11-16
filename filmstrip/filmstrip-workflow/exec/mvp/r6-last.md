미리보기 등장 모션과 플로팅 라벨을 적용했습니다.

- 미리보기는 Astryx `useEntryAnimation('fadeIn')`을 사용합니다. 사진을 교체하면 새로 재생되며, 동작 줄이기 설정에서는 즉시 표시됩니다.
- 공용 `FloatingField`를 편집기와 프리셋 폼의 TextInput·NumberInput·DateInput·Selector에 적용했습니다. Astryx의 실제 `<label>`과 입력 연결을 유지하고, 빈 칸에서는 라벨을 안쪽에 표시합니다. 포커스하거나 값이 있으면 라벨이 위로 이동합니다.
- 라벨과 값이 겹치지 않도록 대상 필드를 **36px에서 52px**로 조정했습니다. 라벨 전환에는 Astryx 모션 토큰을 사용하며, 동작 줄이기 설정에서는 전환을 끕니다.

변경 파일은 [FloatingField.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/FloatingField.tsx), [page.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/page.tsx), [PresetsDialog.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/PresetsDialog.tsx), [globals.css](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/app/globals.css), [FloatingField.test.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/__tests__/FloatingField.test.tsx)입니다.

브라우저에서 사진 최초 선택·교체, 라벨의 빈 값·포커스·입력 상태, 날짜 지우기, 프리셋 폼, 동작 줄이기 설정을 확인했습니다.

- `pnpm typecheck` — EXIT=0
- `pnpm lint` — EXIT=0
- `pnpm test` — EXIT=0, 테스트 28개 실행
- `pnpm build` — EXIT=0

브랜치는 `feat/mvp`를 유지했고 커밋하지 않았습니다.