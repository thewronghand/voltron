# htdemucs 출력은 실행마다 바이트가 다르다

- **증상**: 같은 코드·같은 입력으로 CLI `make`(htdemucs)를 두 번 돌리면 MR·보컬 MP3가 바이트 단위로 다르다. 수정 전후 비교에서 "바뀌었다"로 오인하기 쉽다(melband-roformer 경로는 매번 동일).
- **원인**: Demucs `apply_model` 기본값 `shifts=1`이 매 실행 0~0.5초 사이 무작위 시간 이동(`random.randint`)을 준다. `separate.py`는 이 값을 따로 지정하지 않는다.
- **교훈**: htdemucs 경로를 바이트로 비교할 때는 양쪽 다 `random.seed(0)`을 고정한 뒤 돌린다(예: `python -c 'import random; random.seed(0); from thebooth.cli import app; app()' make ...`). 고정하지 않았다면 PCM으로 풀어 차이 크기를 main↔main 기준과 비교한다(RMS 약 6e-3, 신호 RMS 0.19). 실행 간 결과를 같게 만들지(`shifts=0` 등)는 품질과 함께 따로 정할 일이다.
- 기록: `exec/release-models/`.
