# 관제 세션 Monitor 자동화 불가 제약

## 상황

admin-session이 관제 Claude 세션을 `claude -p ... --output-format json`으로 spawn한다.
이 세션에서 Monitor 도구를 자동으로 띄우고 싶었으나 불가능하다.

## 원인

`-p` (print mode) + `--output-format json`은 **단발성 실행**이다.
Claude가 한 번 응답하고 프로세스가 종료된다.
Monitor처럼 지속적으로 이벤트를 감시하는 도구는 **대화형(interactive) 세션**에서만 동작한다.
두 모드는 양립 불가능하다.

## 실제 제약

- admin-session이 죽으면 관제 세션도 같이 사라짐
- 재시작 시 새 session_id로 새 세션이 뜸 → 이전 대화 컨텍스트 초기화
- Monitor를 다시 띄우려면 **cli 맥북(맥북에어) cmux에서 직접** `claude --resume <id>` 후 수동으로 Monitor 실행해야 함
- 외부(회사)에서는 이 작업을 원격으로 트리거할 방법이 없음

## 컨텍스트 공유 불가 확인 (실험)

같은 session_id를 쓰더라도 `/admin` 채팅과 cmux 대화형 세션은 **컨텍스트를 공유하지 않는다.**

- cmux에서 직접 입력한 내용은 Claude 서버에 저장되지 않고 로컬 터미널 버퍼에만 존재
- `/admin` 채팅(`--resume -p`)은 Claude 서버의 대화 히스토리만 참조
- 따라서 cmux에서 "테스트:3592" 입력 후 `/admin`에서 물어봐도 모름

공유되는 것 / 안 되는 것:
- `/admin` 채팅 메시지끼리 → **공유됨** (같은 session_id로 순차 resume)
- cmux에서 `--resume` 후 직접 대화한 것 → **다음 `/admin` 메시지에서 보임**
- cmux 터미널에서 직접 입력한 것 → **공유 안 됨** (로컬 버퍼만)
- `/admin` 채팅 ↔ cmux 대화형 화면 → **공유 안 됨** (별개 프로세스)

## 결론

Monitor가 필요한 관제 작업은 cli 맥북에 물리적으로 접근하거나 원격 데스크탑이 있어야 한다.
`/admin` 채팅으로 할 수 있는 작업은 단발성 응답이 가능한 것들로 제한된다.
두 채널(채팅 UI / cmux 대화형)을 하나처럼 쓰는 것은 구조적으로 불가능하다.

## 향후 고려

- 맥북에어에 원격 데스크탑(화면 공유) 설정 → 외부에서 cmux 직접 조작 가능
- tmux send-keys 등으로 cmux 세션에 명령 주입하는 방식 (admin-session custom 화이트리스트에 추가 가능)
- 맥북에어 CLAUDE.md에 "시작 시 Monitor 자동 실행" 명시 → cmux에서 resume할 때만 유효, 단발 `-p`에는 무효
