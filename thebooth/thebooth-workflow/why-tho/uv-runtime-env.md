# uv 실행 환경(환경 변수)

T5에서 `app/src/main/runtimeConfig.ts` `runtimeEnv`의 주석 두 개를 지우면서 옮겼다. 원래 주석은 `f0e0f0b` 기준 그대로 인용한다.

## 상위 환경의 HTTP_TIMEOUT도 거른다
- 결정: `runtimeEnv`는 상위 환경에서 `UV_*`와 `HTTP_TIMEOUT`·`VIRTUAL_ENV`·`PYTHONPATH`·`PYTHONHOME`·`CONDA_PREFIX`(Windows는 `WIN_PD_OVERRIDE_LOCAL_APPDATA`도)를 빼고 넘긴다.
- 원래 주석: "이 환경은 사이드카 Python에도 전달되므로 HTTP_TIMEOUT도 함께 차단된다."
- 관련 코드: `app/src/main/runtimeConfig.ts` `runtimeEnv`, `packagedSidecarLaunch`, `app/src/main/runtime.ts` `RuntimeManager` 생성자(`this.env`), `app/src/main/engine.ts` `Engine.start`(`packagedSidecarLaunch(manager.paths, manager.env)`로 사이드카 실행 설정을 만든다).

## UV_HTTP 값 세 개를 고정한다
- 결정: `UV_HTTP_TIMEOUT` 30, `UV_HTTP_CONNECT_TIMEOUT` 10, `UV_HTTP_RETRIES` 3을 명시해 넘긴다.
- 원래 주석: "동봉 uv 0.13.7의 기본값을 고정한다. 정지 자체의 재발을 막는 별도 설정은 아니다." 고정하는 이유는 적혀 있지 않았다.
- 관련 코드: `runtimeConfig.ts` `BUNDLED_UV_HTTP_DEFAULTS`, `runtimeEnv`.
