구현을 중단했습니다. 기존 테스트 기대값과 설계 A가 직접 충돌하며, 지시문은 기대값을 고쳐야 할 경우 멈춰 보고하도록 정합니다.

- [test_align.py:193](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_align.py:193)는 유효한 정렬 결과가 있어도 `Alignment aborted` 또는 `Failed to align text` 경고가 나오면 `align.run`이 예외를 내야 한다고 검사합니다. 설계 A-1은 결과가 있으면 경고와 관계없이 반환하도록 요구합니다.
- [test_align.py:222](/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/tests/test_align.py:222)는 20ms 검사를 `align.run`에서 직접 실패시켜야 한다고 검사합니다. 설계 A-2·A-3은 실패 줄을 제외한 분석과 정책 판정을 공용 파이프라인에서 수행하도록 요구합니다.

설계를 적용하려면 이 테스트들의 기대값을 새 동작에 맞게 교체하고, 경고에 담긴 가사 비노출과 20ms 판정은 새 경로에서 계속 검사해야 합니다. 해당 변경을 허용할지 호출 세션의 결정이 필요합니다.

변경한 파일과 커밋은 없습니다. 게이트는 실행하지 않았으므로 EXIT 값도 없습니다.