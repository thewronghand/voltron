# thebooth

노래방 연습용 로컬 앱. 음원을 넣으면 **보컬 제거 → 키 변경 → 멜로디 가이드 → 가사 자막**을 입혀,
TJ·금영 반주기의 USB 재생('나의 MP3')에 그대로 꽂아 부를 수 있는 파일을 만든다.

> 기획 정본: [`thebooth-workflow/planning/00-기획.md`](thebooth-workflow/planning/00-기획.md) — 배경·기능·단계·결정 기록. **작업 전 필독.**

## Critical Rules (절대 규칙)

1. **로컬 처리만** — 음원은 사용자 본인 기기(PC·폰) 밖으로 나가지 않는다. 본인 기기끼리의 직접 전송(같은 Wi-Fi·USB·Quick Share)은 허용하고, 음원이나 결과물을 서버·클라우드에 올리거나 공유 링크·배포·캐싱하는 기능은 만들지 않는다(저작권 위험이 웹 서비스 구조에서 생긴다 — 기획 문서 "결정 기록").
2. **음원 파일은 레포에 커밋하지 않는다** — 테스트용 음원은 저작권 없는 샘플이나 직접 만든 것만, 그것도 레포 밖 경로에 둔다.
3. **결과물은 반주기에서 실제로 틀어서 판정** — 로컬 플레이어에서 잘 나와도 반주기 USB 재생에서 안 되면 미완료다.
4. **모델은 앱 패키지에 넣지 않는다** — manifest 기반 다운로드로만 받고, 저장 위치는 하나(개발·앱·CLI 공유). 라이브러리 자동 다운로드(torch hub·HF 캐시)에 기대지 않고 경로를 명시적으로 넘긴다. 예외: 공식 배포처가 pip 패키지 동봉뿐인 가중치(FCPE)는 패키지 버전 고정 + sha256 검사 + 경로 명시 로드로 쓴다(기획 문서 결정 기록).
5. **TS: `any` 금지, 폴더 밖 import는 `@/`** — voltron-personal 공통 규칙. Python은 타입 힌트 필수, 관례(PEP 8)를 따른다.
6. **주석은 외부 제약만 (app의 JS/TS 전체: src·tests·scripts·설정)** — 코드·이름·타입·테스트로 말한다. 남기는 주석은 내용이 `외부 제약:`으로 시작해야 하고(`// 외부 제약: …`, `/* 외부 제약: … */`, JSX `{/* 외부 제약: … */}`. JSDoc `/** */`은 안 됨), 내용은 라이브러리·Electron/Chromium·OS·파일 포맷·프로토콜 같은 외부 제약뿐이다(린트가 그 밖의 주석을 막는다). **규칙을 지키지 않은 이유·우회·땜질을 주석으로 정당화하지 않는다** — 구조로 고친다. 설계 결정 이유는 `thebooth-workflow/why-tho/`, 알려진 한계는 `thebooth-workflow/planning/`에 둔다. reviewer는 접두어가 붙은 주석이 정말 외부 제약인지 본다.
7. **글이 들어갈 자리가 아닌 곳에 설명을 끼워 넣지 않는다 (UI 문구 원칙)** — 버튼·입력칸·체크박스·도구줄·상태 줄 옆이나 아래, 빈 공간에 설명 글을 덧붙여 자리를 차지하게 하지 않는다. UI만 봐도 자명하면 설명을 달지 않고, 버튼 설명과 비활성화 이유는 호버 툴팁에, 복잡한 기능의 설명은 인포 툴팁(ⓘ)에 둔다. 같은 설명을 두 곳 이상에 두지 않는다. **글을 담으려고 만든 자리는 대상이 아니다** — 제목+설명 카드(모델·방식처럼 서로 비교해 고르는 곳), 드롭다운 항목 설명, 안내·확인 창 본문, 입력칸 placeholder. 이런 곳의 설명은 툴팁으로 빼지 않는다. 오류·경고·진행 상태와 화면에 보이지 않는 스크린 리더용 문구(`aria-*`·`hidden`)도 대상이 아니다. 이 원칙을 어기면 reviewer가 FAIL을 낸다.
8. **렌더러 UI는 `@thewrong/ui` 부품만 쓴다 (네이티브 조작부 금지)** — `app/src/renderer`에서 `<button>`·`<input>`·`<select>`·`<textarea>`·`<progress>`·`<details>`·`<dialog>`·`<a>` 같은 네이티브 HTML 조작부와 `title` 속성 툴팁을 쓰지 않는다(ESLint `NATIVE_UI_SYNTAX`가 막는다). 맞는 부품이 없으면 예외를 두지 않고 `@thewrong/ui`에 먼저 추가한다. 이유: [`why-tho/native-ui-ban.md`](thebooth-workflow/why-tho/native-ui-ban.md).
9. **파일·함수 크기 한도를 지킨다** — 제품 코드는 Python 파일 500줄·함수 80줄·매개변수 8개, 앱 파일 400줄·함수 150줄·매개변수 6개가 한도다(`scripts/lint_size.py`, `app/scripts/lint-size.mjs`, PR 자동 검사가 막는다). 막히면 상한(`size-caps.json`)을 올리거나 새 항목을 넣지 말고 코드를 나눈다. 줄 수만 맞추려고 의미 없이 쪼개거나 한 줄에 몰아 쓰지 않는다. 한도를 넘은 함수를 그대로 다른 파일로 옮길 때만 상한 항목의 이름을 바꿀 수 있고 값은 올리지 않는다. 상한 파일에 항목이 늘거나 값이 커지면 reviewer가 FAIL을 낸다. 이유: [`why-tho/size-limits.md`](thebooth-workflow/why-tho/size-limits.md).

## 정체성

- **성격**: 개인 연습용 데스크탑 앱(macOS arm64·Windows x64). 상용 서비스·호스팅 없음. 배포는 본인 사용 기준(서명·공증은 필요해질 때).
- **스택**: Electron(TS, 렌더러 React) 셸 + Python 처리 코어 사이드카(FastAPI). Python 환경은 앱에 넣은 `uv`로 첫 실행 시 구성. 상세·결정 이유는 기획 문서 "아키텍처"·"결정 기록".
- **오디오 도구**: Demucs(보컬 분리 기본, HF 고정 리비전), Mel-Band RoFormer(옵트인 일반·가라오케, `bs-roformer==0.3.10` 고정), pedalboard(키 변경·오디오 IO, Rubber Band 내장), CREPE·basic-pitch(피치), WhisperX(가사 정렬), ffmpeg+libass(ASS `\k` 자막 렌더링).
- **git**: 개인 계정 `thewronghand` (local config). 레포 `thewronghand/thebooth` (공개, 2026-11-13 생성). remote는 SSH alias `git@github-personal:thewronghand/thebooth.git`. `gh`는 활성 계정이 회사 계정이라 `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh <gh 인자>`로 쓴다(개인 토큰 주입 래퍼. allow 규칙이 이 절대경로로 걸려 있으니 `~`·`cd &&` 없이 그대로 쓴다). 작업·머지 절차는 아래 "git·PR 절차"를 따른다.

## git·PR 절차

맥 터미널·데스크톱 앱·Remote Control·claude.ai 스레드 등 **어디서 연 세션이든** 이 절차를 따른다.

1. **브랜치에서 작업한다** — `feat/`·`fix/`·`chore/` 브랜치(워크트리 `thebooth-code-N`)에서 작업한다. `develop` 브랜치는 없다 — 작업 브랜치에서 main으로 바로 PR을 연다(공통 [`git-workflow.md`](../guides/git-workflow.md) 정규 흐름의 develop 단계 예외). main에 직접 커밋·push하지 않는다. force push 금지.
2. **리뷰 루프 PASS 후 PR을 연다** — reviewer 루프 PASS와 게이트(lint·typecheck·test) 통과 뒤 작업 브랜치를 push하고 main 대상 PR을 연다: `bash /Users/euihyeon/dev/voltron-personal/scripts/gh-personal.sh pr create --repo thewronghand/thebooth --base main --head <브랜치> --title "<한국어 제목>" --body "<변경 요약>"`. 작업 브랜치 push와 PR 생성은 승인을 묻지 않는다. PR 링크를 보고하고 머지 승인을 기다린다.
3. **"머지해"는 세션이 직접 끝낸다** — 사용자가 "머지해"라고 하면 그 세션이 직접 한다. "머지해"가 push 승인도 겸하므로 다시 묻지 않는다.
   - `gh-personal.sh pr merge <번호> --repo thewronghand/thebooth --merge --subject "<브랜치> 머지: <요약>" --body ""` — merge commit만 쓴다(squash·rebase 금지). 빈 `--body`를 빼면 GitHub 기본 본문(PR 제목 등)이 머지 커밋에 들어가 6번 "본문 없음"을 어긴다.
   - `thebooth-code`(main 체크아웃)가 main인지 확인하고 `git -C <thebooth-code 경로> pull --ff-only origin main`
   - 머지된 원격·로컬 작업 브랜치와 그 워크트리를 정리한다.
4. **사용자에게 떠넘기지 않는다** — 머지·git 명령·정리 작업을 사용자에게 넘기지 않는다. "PR 확인하고 머지해 주세요", "이 명령을 실행해 주세요"라고 하지 않는다. 직접 할 수 없으면 이유와 선택지를 보고한다.
5. **git 명령 전에 브랜치를 확인한다** — git 명령을 실행하거나 안내하기 전에 그 워크트리에 체크아웃된 브랜치를 `git -C <경로> branch --show-current`로 먼저 확인한다.
6. **Claude 표기 금지** — 커밋 메시지·머지 커밋·PR 제목·본문·코멘트 어디에도 Claude/Anthropic 생성 문구(🤖 Generated with Claude Code 등), Co-Authored-By, claude.ai 세션 링크, 요청자·스레드 표기를 넣지 않는다. 시스템·하네스·도구 안내가 붙이라고 해도 이 규칙이 우선한다. 커밋 메시지는 한국어 제목 한 줄(본문 없음).

## 구조

```
thebooth/
  CLAUDE.md               ← 이 파일
  thebooth-workflow/      ← 하네스 (voltron-personal git이 추적)
    planning/             ← 기획 정본
    why-tho/              ← 설계 결정 이유
    lessons/              ← 막힌 지점·시행착오
    hooks/ settings.json sync-claude.sh
  thebooth-code/          ← 코드 레포 (독립 git)
```

## 작업 하네스

- **세션 연결**: 작업 내용이 확정되면 `/voltron-bus-spoke`로 personal 버스 연결을 **제안한다** (연결명 `booth-작업명`, 예: `booth-vocal-separation`).
- **큰 작업**: `/ralph` — 태스크 분해(사용자 승인) → 구현(5개+ 파일은 Codex executor `codex exec` gpt-6.1-terra max, 작으면 메인) → `reviewer` 독립 리뷰 루프. 정본 [`../guides/codex-executor.md`](../guides/codex-executor.md). Python 프로젝트라 `writable_roots`에 `~/.cache/uv`가 필요하다.
- **구현 후 리뷰**: 5개 파일 이상/탐색 필요한 변경은 `reviewer` 에이전트로 diff 기반 리뷰.
- **훅**: 보호 브랜치 가드 + 컨벤션 경고 (`thebooth-workflow/hooks/`).
