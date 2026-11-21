# GUT 단위 테스트 — 순수 로직 회귀 방지

웹의 Vitest/Jest에 해당. 화면 없이 순수 로직(좌표·거리·타겟팅·승패판정·시너지 계산)을 자동 검증한다. **로직 변경 시 관련 테스트를 돌리고, 새 로직엔 테스트를 추가한다.**

## 설치 (이미 됨)
- GUT v9.4.0 → `addons/gut/`. (출처: github.com/bitwes/Gut, Godot 4용 branch v9.4.0)
- 테스트는 `test/unit/test_*.gd`, `extends GutTest`.

## 실행 (코드 레포 루트에서)
```bash
GODOT="/Applications/Godot.app/Contents/MacOS/Godot"
"$GODOT" --headless -s addons/gut/gut_cmdln.gd -gdir=res://test/unit -gexit 2>&1 | tail -30
```
- `-gdir` 테스트 폴더, `-gexit` 끝나면 종료. `-gtest=res://test/unit/test_x.gd` 로 단일 파일만.

## 첫 실행 시 / class_name 에러 나면
```
ERROR: Some GUT class_names have not been imported.
```
→ 한 번 임포트해서 클래스 등록:
```bash
/Applications/Godot.app/Contents/MacOS/Godot --headless --import
```
그 뒤 다시 실행하면 통과.

## 자주 쓰는 assert (GutTest)
`assert_eq / assert_ne / assert_true / assert_false / assert_lt / assert_gt / assert_almost_eq / assert_null / assert_not_null`

## 무엇을 테스트하나
- ✅ 순수 계산: HexGrid 거리·인접·범위, 시너지 단계 계산, 데미지 공식.
- ✅ 로직 결정: 타겟 선정, 승패 판정.
- ❌ 시각/게임감은 GUT 영역 아님 → 헤드리스 시뮬(`godot-headless-sim.md`)·사용자 GUI.
