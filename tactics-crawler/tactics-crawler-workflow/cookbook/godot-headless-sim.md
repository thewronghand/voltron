# 헤드리스 전투 시뮬 — 구현마다 한 번 자가검증

화면 없이 전투를 빠르게 돌려 결과·이상치를 print. **전투 로직·밸런스·시너지를 바꿀 때마다 Claude가 직접 돌려** 정상성을 확인한 뒤 사용자 GUI에 넘긴다. 웹의 통합 테스트에 해당.

## 실행 (코드 레포 루트)
```bash
/Applications/Godot.app/Contents/MacOS/Godot --headless -s res://test/sim_battle.gd 2>&1 | grep -vE "^Godot Engine|^$"
```
- 종료코드 0 = OK, 1 = FAIL(이상치/교착). `$?`로 확인 가능.

## 무엇을 잡나
- 전투 정상 종료 여부 (승자 나옴 / 무한루프·교착 = 상한 틱 초과)
- HP 음수 등 수치 이상치
- (확장) 시너지 켠 팀이 실제로 이기는지, 밸런스 한쪽 압도 여부

## 구조 (test/sim_battle.gd)
- `extends SceneTree` + `_initialize()` → `-s`로 직접 실행, 끝나면 `quit()`.
- `Battle.step(delta)`를 수동 루프로 빠르게 반복(트리 부착·_process 불필요).
- `FIXED_DELTA=1/30`, `MAX_TICKS` 안전 상한.

## 함정 (겪은 것)
- **GDScript 람다는 외부 지역변수 재할당을 바깥으로 전파 못 함**(값 캡처). 시그널 콜백에서 결과를 받으려면 딕셔너리/배열(참조형)에 담는다. `var d={}; sig.connect(func(x): d.v=x)`.
- 새 대진·시너지를 추가하면 `_run_one()`을 복제해 케이스를 늘린다.
