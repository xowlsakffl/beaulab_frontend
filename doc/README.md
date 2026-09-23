# 프론트 개발자 온보딩 및 업무 안내

| 항목        | 내용                                              |
| ----------- | ------------------------------------------------- |
| 대상        | 신규 프론트 개발자 및 협업 담당자                 |
| 코드 확인일 | 2026-09-22                                        |
| 우선 업무   | React Native 앱 구현 준비와 핵심 사용자 흐름 개발 |
| 현재 범위   | 웹 3개 구현, RN 앱 미구현                         |

## 문서 읽는 순서와 업무 범위

1. 이 문서에서 설치·실행·접근 권한을 준비한다.
2. [구조 안내](architecture.md)에서 앱·패키지·도메인 경계를 확인한다.
3. [Git 협업 및 변경 관리](git-workflow.md)에서 브랜치·커밋·PR·충돌 해결 절차를 확인한다.
4. [API와 인증](api.md), [보안 적용 현황](security-status.md)에서 웹과 앱의 인증 경계·미해결 항목을 확인한다.
5. [React Native 앱 개발 착수 계획](mobile-app.md)에 따라 첫 기능과 API 준비 상태를 정리한다.
6. 기존 웹을 변경할 때 [화면 개발 규칙](development.md)과 [도메인 주의사항](domain-pages.md)을 적용한다.

프론트 담당 범위는 화면 구현뿐 아니라 상태·API·권한 UX·오류·검증·공통 패키지·배포 영향 관리까지다. 서버 인가와 데이터 무결성은 백엔드와 함께 확인하고, 기획과 정상·실패 흐름의 완료 기준을 맞춘다.

## 백엔드를 자기 PC에서 실행하기

AWS나 공용 서버 없이 개발하려면 백엔드 저장소의 [로컬 API 설치·실행](https://github.com/beaulab/beaulab_new_dev/blob/master/develop-doc/local-setup.md)과 [개발 데이터 안내](https://github.com/beaulab/beaulab_new_dev/blob/master/develop-doc/development-data.md)를 따른다. 전용 환경 예시와 FrontendDevelopmentSeeder로 개인 로컬 DB를 준비한다. 기본 전체 Seeder를 실행하거나 다른 개발자의 DB를 복사하지 않는다.

## 1. 실행 준비

- Node.js: 현재 확인한 환경은 22.22.1이며, 설치된 Next.js의 최소 요구 버전은 20.9.0입니다. 저장소에 Node 버전 고정 파일은 없습니다.
- pnpm: 루트 `package.json`의 `packageManager` 기준, 현재 10.29.2입니다.
- 백엔드: Laravel API를 별도 실행해야 합니다. 프론트 개발 서버가 DB·Redis·메일 작업자를 시작하지는 않습니다.
- Windows에서는 WSL 안의 저장소를 WSL Node/pnpm으로 실행합니다. 같은 `node_modules`를 Windows와 WSL에서 번갈아 설치하지 않습니다.

저장소 루트에서 실행합니다.

```bash
pnpm install --frozen-lockfile
```

로그인용 개발 계정은 담당자에게 받습니다. 문서에 공용 비밀번호나 운영 계정을 기록하지 않습니다.

## 2. 환경변수

작업할 앱의 `.env.local`에 아래 값을 설정합니다. 현재 저장소에는 복사할 `.env.example`이 없습니다.

```dotenv
API_URL=http://127.0.0.1:8000
```

| 변수                            | 위치      | 용도                                                           |
| ------------------------------- | --------- | -------------------------------------------------------------- |
| `API_URL`                       | 각 웹앱   | Next 서버가 연결할 Laravel 주소. 끝에 `/api/v1`을 붙이지 않음  |
| `NEXT_PUBLIC_API_URL`           | staff-web | 상대 미디어 경로의 공개 주소. 로컬 예: `http://localhost:8000` |
| `NEXT_PUBLIC_KAKAO_MAP_APP_KEY` | staff-web | 주소의 좌표 변환에 사용하는 Kakao JavaScript 키                |

`NEXT_PUBLIC_*` 값은 브라우저에 공개됩니다. 비밀 키를 넣지 않습니다. `NEXT_PUBLIC_API_URL`은 API rewrite의 이전 설정 호환용으로도 쓰이지만, 새 설정에서는 서버용 `API_URL`을 명시합니다. 설정을 바꾸면 해당 Next 서버를 다시 시작합니다. Turbo build는 `API_URL`을 작업 환경변수와 캐시 키에 포함하고, 각 앱의 `.env*` 파일도 캐시 입력에 포함합니다.

주소 좌표 변환 키는 기존 `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY`도 fallback으로 읽습니다. 단순 주소 검색과 좌표 변환은 별도 연동입니다.

브라우저의 API 요청 주소는 웹과 같은 출처의 `/api/v1/staff`, `/api/v1/hospital`, `/api/v1/user`입니다. 컴포넌트에서 백엔드 호스트를 직접 호출하지 않습니다.

병의원 가입·재설정 메일을 확인할 때는 **백엔드 설정**도 필요합니다.

```dotenv
HOSPITAL_ACCOUNT_INVITATION_URL=http://localhost:3002/account/create
PASSWORD_RESET_HOSPITAL_URL=http://localhost:3002/password/reset
```

메일 발송 설정과 큐 작업자는 백엔드 담당자에게 확인합니다. 발송 접수 성공과 실제 메일 도착은 다릅니다.

## 3. 필요한 웹만 실행

각 명령은 별도 터미널에서 실행합니다.

```bash
pnpm --filter staff-web dev
pnpm --filter hospital-web dev
pnpm --filter user-web dev
```

| 앱           | 접속                        | 첫 확인                               |
| ------------ | --------------------------- | ------------------------------------- |
| staff-web    | http://localhost:3000/login | 로그인 후 권한이 있는 메뉴 접근       |
| hospital-web | http://localhost:3002/login | 로그인 또는 발송받은 초대 링크로 가입 |
| user-web     | http://localhost:3001       | 기본 로그인·계정 화면                 |

`pnpm dev`는 세 웹을 모두 실행합니다. 보통은 맡은 앱만 켜면 됩니다. 공통 패키지는 workspace 소스로 연결되므로 별도 서버나 npm 배포 없이 변경 사항이 반영됩니다.

초대·재설정 링크는 서버에서 발급한 전체 URL을 사용합니다. 임의 문자열이나 DB에 저장된 토큰 해시로 접근하면 유효하지 않습니다.

## 4. 기존 웹 작업 순서

1. [구조 안내](architecture.md)에서 담당 앱과 도메인 폴더를 찾습니다.
2. 비슷한 기존 화면의 Client, `components`, `hooks`, `lib`를 함께 읽습니다.
3. [화면 개발 규칙](development.md)에 따라 공통 UI와 조회 흐름을 재사용합니다.
4. 새 API·화면이면 [API와 인증](api.md)의 권한·캐시 처리도 확인합니다.
5. 작업 후 포맷·lint·타입 검사와 실제 화면 확인을 합니다. [검증 기준](development.md#검증) 참고.

신규 앱 담당자는 [React Native 착수 계획](mobile-app.md)을 따른다. 병의원 관리자 개발자는 [Hospital Web 시작점](architecture.md#hospital-web-시작점)에서 시작합니다. 직원 관리자 화면을 앱째 복사하지 않습니다.

## 자주 막히는 부분

| 증상                              | 먼저 확인할 것                                                        |
| --------------------------------- | --------------------------------------------------------------------- |
| 로그인 `Failed to fetch` 또는 502 | Laravel 실행 여부, Next 서버의 `API_URL`, 실제 포트                   |
| 새 창에서 세션이 안 이어짐        | 같은 앱·같은 호스트인지 확인. `localhost`와 `127.0.0.1`을 섞지 않기   |
| 419 오류                          | CSRF 오류 코드인지 링크 만료인지 구분. 쿠키와 백엔드 허용 Origin 확인 |
| 새 메뉴가 안 보이거나 403         | 사용자 permission과 staff `route-permissions.ts` 매핑 확인            |
| 초대·재설정 메일이 안 옴          | 백엔드 메일 설정, 큐 실패 로그, 로컬 메일 수신 도구 확인              |
| 이미지만 안 보임                  | API 응답 미디어 URL과 `NEXT_PUBLIC_API_URL` 확인                      |
| 첫 방문만 느림                    | Next 개발 서버 최초 컴파일과 API 응답 시간을 분리해 확인              |

백엔드의 웹 허용 Origin·세션 설정은 `config/web_auth.php`, 초대와 재설정은 `config/hospital_account_invitation.php`, `config/password_reset.php`가 기준입니다. 개발 포트를 바꾸면 백엔드 허용 Origin과 메일 링크도 함께 확인합니다.
