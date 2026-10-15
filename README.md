# 뷰랩 프론트엔드

직원 관리자, 병의원 웹, 사용자 웹과 공통 패키지를 관리하는 Next.js 모노레포입니다. 문서는 인력 채용·인수인계가 아니라 현재 웹 시스템과 UI의 기준을 설명합니다.

- [프론트 기준서](docs/README.md), [구조](docs/architecture.md)
- [API·세션·권한·캐시](docs/data-access.md), [UI 기준](docs/ui-standards.md), [화면 흐름](docs/screen-flows.md)
- [챗봇 SDK](docs/chatbot-sdk.md), [실행·검증](docs/development-verification.md), [AGENTS](AGENTS.md)
- [공통 업무 기준서](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/README.md)

## 구성

| 앱           | 기본 개발 포트 | 범위                  |
| ------------ | -------------- | --------------------- |
| staff-web    | 3000           | 직원 업무 화면        |
| hospital-web | 3002           | 병의원 계정·인증·챗봇 |
| user-web     | 3001           | 기본 사용자 인증·계정 |

공통 패키지는 api-client, auth, types, ui-admin, hospital-chatbot-sdk입니다. React Native 앱과 별도 뷰티 웹은 현재 없습니다. 사용자 API가 소비자 화면 전체의 완성을 뜻하지 않습니다.

## 시작

```bash
pnpm install --frozen-lockfile
pnpm --filter staff-web dev
```

[실행·검증 문서](docs/development-verification.md)에서 API 환경·SDK·검사 범위를 확인합니다. 프론트 실행을 위해 DB 초기화·외부 발송·전체 큐를 자동 실행하지 않습니다.

기술 버전·명령은 [package.json](package.json), 업무 메뉴는 [sidebar-menu](apps/staff-web/components/common/sidebar-menu.tsx)가 기준입니다.
