앨범만 저장할 때는 이제 팝오버를 열어도 렌더하지 않고, **완료**를 누르면 사진마다 렌더 → 업로드 → 결과 해제 순서로 처리합니다. 이전에는 팝오버를 여는 순간 전체 사진을 렌더해 보관했습니다. 실패한 장은 원인을 표시하고 다음 장으로 넘어가며, 재시도 시 실패한 장만 다시 처리합니다. [SavePopover.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:77)

체크 전환은 다음처럼 처리했습니다. [SavePopover.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/SavePopover.tsx:198)

- 파일 내보내기를 켜면 필요한 장을 미리 렌더합니다. 파일 공유는 기존처럼 클릭 처리 안에서 동기 호출합니다.
- 파일 내보내기를 끄고 앨범만 선택하면 기존 렌더 결과를 비우고, 완료 후 한 장씩 다시 처리합니다.
- 미리 렌더하거나 저장하는 동안에는 체크 변경과 닫기를 막습니다.

순차 처리와 두 종류의 실패 재시도에 대한 테스트를 추가했습니다. 브라우저에서는 모의 저장소를 사용해 초기 렌더 0회, 첫 업로드 중 다음 장 렌더 대기, 체크·닫기 잠금, 실패 장 재시도를 확인했습니다. [SavePopover.test.tsx](/Users/euihyeon/dev/voltron-personal/filmstrip/filmstrip-code/src/components/__tests__/SavePopover.test.tsx:86)

검증 결과: `pnpm typecheck` **EXIT=0**, `pnpm lint` **EXIT=0**, `pnpm test` **EXIT=0**(154개 테스트), `pnpm build` **EXIT=0**. 지정한 `.next/static` 문자열 검색 결과는 없고, `next-env.d.ts`는 원복했습니다.