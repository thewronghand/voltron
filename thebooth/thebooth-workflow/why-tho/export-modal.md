# 내보내기 모달

## 저장 폴더를 다시 고르면 모달의 이전 안내를 지운다
- 결정: 저장 폴더를 다시 고르는 순간 모달의 이전 쓰기 실패 안내를 지운다. 새 폴더도 막히면 ExportForm이 폴더 줄 아래에 안내를 띄운다.
- 이유: 중복 방지(원래 주석 표현). 모달 안내와 ExportForm의 폴더 줄 안내가 함께 남지 않게 한다.
- 관련 코드: `app/src/renderer/src/features/songs/ExportModal.tsx`, `ExportForm.tsx`.

## 내보내는 중에는 아이콘으로 진행 표시를 다시 연다
- 결정: 내보내기가 도는 중이면 아이콘으로 진행 표시를 다시 열 수 있다.
- 이유: 사용자 결정 4(원래 주석 표기).
- 관련 코드: `app/src/renderer/src/features/songs/songLogic.ts`.

## 형식 단계 없이 한 화면에서 MP4·MP3를 함께 고른다
- 결정: 형식(스테퍼 1단계)을 없애고 맨 위에 「영상 (MP4)」·「음성 (MP3)」 체크 카드를 반반 너비로 둔다. 둘 다 고를 수 있어 「같은 키로 MP3도 함께 만들기」는 없앴다. MP4를 고르지 않으면 영상 설정은 숨기지 않고 회색으로 잠근다. MP4를 쓸 수 없으면 새로 고르지는 못하게 끄되 이미 고른 MP4는 끌 수 있게 둔다(저장된 기본값이 MP4인데 ffmpeg가 없어진 경우 갇히지 않게).
- 이유: 사용자 피드백(2026-12-09). 형식에 따라 다음 단계가 바뀔 일이 없고, 같은 키로 MP3를 함께 만드는 선택지가 이미 있었으므로 형식 자체를 복수 선택으로 합쳤다. '고급' 접기도 접어 둘 만큼 내용이 없어 없앴다.
- 관련 코드: `app/src/renderer/src/features/songs/ExportForm.tsx`, `ExportModal.tsx`, `songLogic.ts`(toggleFormat).

## 파일 이름은 곡 제목으로 채운 입력칸, 기본값에 저장하지 않는다
- 결정: 처리 엔진 ExportSettings에 `file_name`(파일 이름 앞부분)을 두고, 뒤에는 지금처럼 키 이름과 겹침 번호가 붙는다. 모달은 열 때마다 곡 제목으로 채우고, 내보낸 뒤 export_defaults에는 `file_name`을 비워 저장한다. 비우면 곡 제목을 쓴다. 길이 상한은 두지 않는다(제목에도 없고, 파일 이름은 safe_title이 80자·120바이트로 자르고 `/` 같은 글자를 `_`로 바꾼다).
- 이유: 사용자가 "자동 생성된 값이 들어 있는 입력칸"을 원했다. 저장하면 곡 제목을 고친 뒤에도 옛 이름이 남는다. 키가 여러 개면 파일도 여러 개라 키 이름 부분은 입력칸 오른쪽에 보여 주기만 한다(「- 원키 외 2개」).
- 관련 코드: `src/thebooth/song.py`(ExportSettings.file_name), `src/thebooth/export_files.py`(available_paths), `src/thebooth/export_inputs.py`(saved_options), `ExportForm.tsx`.

## 가이드 음량 미리듣기는 키 미리듣기 API로 20초를 만든다
- 결정: 편집기 「키 전환」 모달의 「미리듣기」와 같은 `/preview/key`로 MR+가이드를 내보낼 음량(피크 감소 포함)으로 20초 만든다. 시작은 모달을 연 순간의 편집기 재생 위치(0이면 곡 길이의 1/3, 맛보기와 같은 규칙), 키는 키 목록 첫 번째. 듣는 중 음량·MR 방식을 바꾸면 같은 구간을 새 값으로 다시 들려준다. 요청은 한 줄로 세워 앞선 요청이 끝난 뒤 최신 값만 보낸다. 멈춘 뒤에 끝난 요청이나 재생 장치 깨우기(resume)는 소리를 내지 않는다(훅의 요청 번호·재생기의 세대 번호).
- 이유: 내보내기 시점엔 음표가 이미 있어 바로 들을 수 있다(사용자 지적). 같은 구간을 반복해야 음량 비교가 된다. 서버 키 미리듣기는 한 번에 하나만 받아(409) 슬라이더를 끄는 동안 요청을 겹쳐 보내면 실패하므로 줄을 세운다.
- 관련 코드: `app/src/renderer/src/features/songs/useGuidePreview.ts`, `guidePreviewPlayer.ts`, `features/editor/EditorContainer.tsx`(재생 위치 전달).

## 내보내기 폴더는 직접 고른 곡만 기억한다
- 결정: 폴더는 환경 설정의 내보내기 폴더를 따르고, [폴더 선택]으로 고른 폴더로 내보낸 곡만 `output_dir_picked`로 그 폴더를 기억한다. 설정 폴더와 같은 폴더를 고르면 다시 설정을 따른다.
- 이유: 전에는 한 번 내보내면 그때의 폴더가 곡에 남아, 환경 설정에서 폴더를 바꿔도 옛 폴더가 채워졌다.
- 관련 코드: `app/src/renderer/src/features/songs/ExportModal.tsx`, `ExportForm.tsx`.

## 나중에 생긴 내보내기 항목은 기본값이면 저장하지 않는다
- 결정: `output_dir_picked`·`file_name`처럼 나중에 생긴 항목은 기본값이면 프로젝트에 쓰지 않는다.
- 이유: 항목을 쓰면 이전 버전으로 저장한 프로젝트가 업데이트만 해도 '저장하지 않은 변경 있음'으로 보인다. 변경 판정이 저장 내용 비교이기 때문이다.
- 관련 코드: `src/thebooth/song.py` `ExportSettings`.
