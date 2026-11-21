# 효과음 파이프라인 — 매니페스트 → 빌드 → Sfx.play()

> 원칙: **Claude에게 소리를 0부터 합성시키지 않는다.** 순수 오실레이터는 음정감이 강해 "악기 소리"가 된다.
> 실제 녹음 샘플(CC0)을 레이어링·가공하고, 절차 합성은 노이즈·스윕 같은 보조 레이어로만 쓴다.

## 구조 (코드 레포)

```
tools/sfx/                 ← .gdignore(tools/)로 Godot 임포트 제외
  sfx.json                 ← 매니페스트 (정본) — 효과음 추가·수정은 여기만
  build.py                 ← uv inline script (numpy·pedalboard·soundfile·matplotlib)
  sources/kenney_*/        ← Kenney CC0 원본 (License.txt 동봉)
  sources/elevenlabs/      ← ElevenLabs 생성물 캐시 + prompts.json (빌드가 자동 기록)
  report/                  ← 청취·검증 리포트 (git 제외)
assets/sfx/<id>_<n>.ogg    ← 빌드 산출물 (커밋함 — 파이프라인 없이도 게임이 돈다)
assets/sfx/sfx_bank.gd     ← 자동 생성 SfxBank (직접 수정 금지)
scripts/sfx.gd             ← 오토로드 Sfx. ID → AudioStreamRandomizer
```

## 루프

1. `tools/sfx/sfx.json` 수정
2. `uv run tools/sfx/build.py` (특정 ID만: `uv run tools/sfx/build.py atk_melee`)
3. 리포트 확인 — `tools/sfx/report/report.json`(수치) / `*.png`(파형·스펙트로그램) / `index.html`(브라우저로 열면 청취 가능)
4. Godot 임포트: `Godot --headless --import --path .` (새 ogg·클래스 등록)
5. 스모크: `Godot --headless --path . -s res://test/sim_sfx.gd` → `=== SFX 스모크 OK ===`
6. 게임감(볼륨 밸런스·타이밍)만 사용자가 들어보고 확인

## 매니페스트 레이어 타입

| type | 용도 | 주요 키 |
|------|------|---------|
| `sample` | 녹음 샘플 | `files`(glob — 변형마다 다른 파일 순환), `start_ms`/`len_ms`, `reverse` |
| `synth` | sfxr식 보조 레이어 | `wave`(sine/square/saw/triangle/noise), `freq`[시작,끝], `dur_ms`, `attack_ms`, `decay`, `noise_mix` |
| `elevenlabs` | 샘플로 안 되는 소리 | `id`, `prompt`, `count`, `duration_s`, `prompt_influence` |

공통 키: `gain_db`, `offset_ms`, `pitch`(반음), `pitch_jitter`(변형별 랜덤 반음), `fx`
사운드 키: `variants`, `volume_db`(게임 내 믹스 레벨), `pitch_rand`/`volume_rand_db`(재생 시 랜덤), `max_ms`, `trim_db`, `fade_out_ms`, `fx`
`fx`는 pedalboard 클래스명 그대로: `{"type": "LowpassFilter", "cutoff_frequency_hz": 4000}`, `Reverb`, `HighpassFilter`, `Compressor`, `Bitcrush` 등.

## 리포트 읽는 법

- `clipped_before_norm` ⚠️ — 레이어 합이 0dBFS 초과. 정규화로 복구되지만 레이어 `gain_db`를 낮출 것.
- `flatness`(스펙트럼 평탄도) — 낮을수록 음정감↑. 0.05 미만인데 의도가 아니면(징글 제외) 노이즈 레이어를 섞는다. 저역 쿵 소리(사망음)도 낮게 나오니 스펙트로그램과 같이 볼 것.
- 피크는 항상 -1dBFS로 정규화된다. **소리 간 상대 볼륨은 `volume_db`로** 조절.

## ElevenLabs

- 무료 플랜은 웹 UI 다운로드가 막혀 있음(2026-10 확인). → API 사용.
- 사용자가 직접 `export ELEVENLABS_API_KEY=...` 후 빌드하면, 캐시에 없는 것만 생성해 `sources/elevenlabs/<id>_<k>.mp3`에 저장. 이후 빌드는 캐시 재사용(크레딧 재소모 없음).
- 웹에서 받은 파일을 같은 경로에 직접 둬도 된다.
- 라이선스: 무료 플랜 생성물은 상업 이용 제한·출처 표기 조건이 있을 수 있음 — 출시 전 플랜 약관 재확인.

## 함정

- `--check-only` 단독 검사는 오토로드를 등록하지 않아 `Identifier not found: Sfx`가 뜬다 → 오탐. 실제 확인은 `sim_sfx.gd`로.
- 헤드리스에서 재생 중인 소리를 둔 채 `quit()`하면 ObjectDB 누수 경고 — 플레이어 `stop()` 후 몇 프레임 뒤 종료.
- macOS엔 `timeout` 명령이 없다.
