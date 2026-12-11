# 앱 내 업데이트

## electron-updater를 쓰지 않고 직접 교체한다
- 결정: GitHub 최신 릴리스 API를 읽어 설치 파일을 받고, 크기·sha256(API `digest`)을 대조한 뒤 맥은 앱 번들을 바꾸고 윈도우는 NSIS 설치 파일을 무인 실행한다.
- 이유: 맥 자동 업데이트(Squirrel.Mac, electron-updater 포함)는 서명된 앱만 지원하는데 thebooth는 서명이 없다(Apple 개발자 프로그램 연 $99). 앱이 직접 받은 파일에는 격리 속성이 붙지 않아 서명 없이도 교체·재실행된다(2026-12-12 실측).
- 감수한 것: 업데이트 파일의 신뢰는 GitHub 릴리스에만 기댄다.
- 관련 코드: `app/src/main/updater.ts`, `updateRelease.ts`, `updateInstaller.ts`.

## 교체는 앱 종료 정리가 끝난 뒤에 한다
- 결정: 설치는 일반 종료(`before-quit` → `CloseGuard`)를 그대로 타고, 처리 엔진 정리가 끝난 시점에만 교체를 시작한다. 종료를 취소하면 설치 예약도 취소한다.
- 이유: 저장 안 한 변경·곡 옮기기 확인을 우회하지 않기 위해서다.

## 앱 번들은 `/bin/rm`으로 지운다
- 이유: Electron의 `node:fs`는 `app.asar`를 폴더로 다뤄 `rm`이 ENOTEMPTY로 실패한다. 일반 Node로 도는 vitest에서는 드러나지 않아 Electron 런타임으로 도는 회귀 테스트를 뒀다.
