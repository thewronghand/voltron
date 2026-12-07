# 외부 주소 열기

## 기본 브라우저로는 https 주소만 연다
- 결정: 기본 브라우저로 여는 주소는 https만 허용하고, 사용자 정보가 붙은 주소는 거부한다. 렌더러의 라이선스 링크도 이름이 있고 https일 때만 보인다.
- 이유: 라이선스 링크는 모두 https다. (사용자 정보 거부의 이유는 원래 주석에 없다.)
- 관련 코드: `app/src/main/externalUrl.ts` `externalUrl`, `app/src/renderer/src/features/prepare/modelDisplay.ts` `licenseLink`.
