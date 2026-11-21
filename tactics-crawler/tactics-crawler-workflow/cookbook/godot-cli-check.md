# Godot CLI 검사 — 코드 쓴 뒤 GUI 넘기기 전 셀프 체크

웹의 `tsc --noEmit`에 해당. **GDScript 작성/수정 직후, 사용자에게 ▶ 누르라고 하기 전에 반드시 돌린다.** 문법·파서 에러는 여기서 잡고, 시각/게임감만 사용자 GUI 확인에 맡긴다.

## Godot 실행 경로 (macOS, brew cask)
```
/Applications/Godot.app/Contents/MacOS/Godot
```

## 단일 스크립트 문법 검사
```
/Applications/Godot.app/Contents/MacOS/Godot --headless --check-only --path . --script scripts/<file>.gd
```

## 전체 스크립트 일괄 검사 (코드 레포 루트에서)
```bash
GODOT="/Applications/Godot.app/Contents/MacOS/Godot"
for f in scripts/*.gd; do
  out=$("$GODOT" --headless --check-only --path . --script "$f" 2>&1 | grep -iE "error|SCRIPT ERROR")
  if [ -n "$out" ]; then echo "[$f]"; echo "$out"; fi
done
echo "=== 검사 완료 (출력 없으면 전부 OK) ==="
```

## 런타임/크래시·print 로그 확인 (화면 없이 실행)
```
/Applications/Godot.app/Contents/MacOS/Godot --headless --path .
```
> 자동전투처럼 끝나는 게 있으면 print 로그·런타임 에러가 터미널로 나온다. 무한 루프성이면 `timeout` 으로 감싼다.

## 못 잡는 것 (사용자 GUI 필요)
- 시각적 문제(겹침·방향·색), 게임 느낌(속도·재미), 입력 반응 등.

## 주의
- **오토로드(`Sfx` 등) 참조 스크립트는 `--check-only` 단독 검사에서 `Identifier not found`가 뜬다** — 단독 모드는 오토로드를 등록하지 않아서 생기는 오탐. 해당 스크립트는 `-s res://test/sim_sfx.gd`처럼 실제 씬을 띄워 확인.
- 이 프로젝트는 **"Variant로 추론됨" 경고를 에러로 승격**한다. `Dictionary.get()` 등 Variant 반환을 `:=`로 받지 말고 타입 명시하거나 `match` 사용.
- 타입 미상 배열에서 꺼낸 루프 변수는 `for d: Vector2i in arr` 처럼 타입 박아야 `cell + d` 추론이 풀린다.
