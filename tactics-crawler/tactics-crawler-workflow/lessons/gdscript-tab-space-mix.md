# GDScript 탭/스페이스 혼용 파싱 깨짐

## 증상
- 실행 시 `Parse Error: Used space character for indentation instead of tab as used before in the file.`
- 이어서 `Could not parse global class "Battle"` 등 그 클래스를 참조하는 파일까지 연쇄 실패.

## 원인
- battle.gd 한 줄의 들여쓰기가 `[SP][TAB][TAB]`로, 탭 사이에 스페이스 1개가 끼었다.
- GDScript는 한 파일 안에서 탭/스페이스 혼용을 금지 → 파싱 실패.
- 커밋 시점엔 멀쩡했으나, 이후 에디터/린터가 파일을 건드리며("modified" 시스템 알림) 들여쓰기가 오염됨.

## 교훈
1. **커밋 직전에도 CLI 검사를 돌린다** — 작성 직후뿐 아니라, 외부(에디터/린터)가 파일을 만진 뒤에도. cookbook `godot-cli-check.md` 참조.
2. 들여쓰기 깊이를 고칠 때 **앞 줄 블록 구조를 먼저 확인**한다. (`for x:` 본문은 탭 +1단). 깊이를 눈대중하지 말고 위/아래 줄과 비교.
3. 진단은 `awk`로 탭/스페이스를 가시화: `awk 'NR==N{gsub(/\t/,"[TAB]");gsub(/ /,"[SP]");print}'`.

## 빠른 진단/수정
```bash
# 어느 줄이 깨졌는지
/Applications/Godot.app/Contents/MacOS/Godot --headless --check-only --path . --script scripts/<f>.gd 2>&1 | grep -i parse
# 해당 줄 들여쓰기 가시화 후 탭으로 통일
```
