# Render CLI 운영 패턴

## 설치 및 로그인

```bash
brew install render
render login  # 브라우저에서 penfreak77@gmail.com 로그인
render workspace set tea-d8vtvqe7r5hc73altc20
```

## 서비스 정보

| 항목 | 값 |
|------|-----|
| 서비스명 | escapist |
| 서비스 ID | `srv-d8vu4an7f7vs739j4nq0` |
| 워크스페이스 ID | `tea-d8vtvqe7r5hc73altc20` |
| URL | https://escapist.onrender.com |

## 자주 쓰는 명령어

```bash
# 최근 배포 목록 + 상태 확인
render deploys list srv-d8vu4an7f7vs739j4nq0 --output text

# 실시간 로그 (배포 실패 디버깅)
render logs --resources srv-d8vu4an7f7vs739j4nq0 --output text --limit 50

# 로그 tail (서버 실시간 모니터링)
render logs --resources srv-d8vu4an7f7vs739j4nq0 --tail

# 수동 배포 트리거
render deploys create srv-d8vu4an7f7vs739j4nq0 --confirm

# 서비스 재시작
render restart srv-d8vu4an7f7vs739j4nq0 --confirm
```

## CI/CD 흐름

```
로컬 feat/* 브랜치
    ↓ git push origin feat/*
    ↓ develop 머지 (/finish-task)
    ↓ main 머지 (수동 또는 /finish-task)
    ↓ git push origin main
    → Render 자동 감지 → 빌드 → 배포
```

- main 브랜치 push → Render 자동 배포 트리거
- 배포 소요 시간: 빌드 ~3분 + 기동 ~30초

## 배포 실패 시 디버깅 순서

1. `render deploys list ...` 로 최신 배포 상태 확인
2. `render logs ...` 로 에러 메시지 확인
3. 에러 수정 후 `render deploys create ... --confirm` 으로 재배포
