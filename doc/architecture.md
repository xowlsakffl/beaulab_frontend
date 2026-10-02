# 구조 안내

## 앱과 패키지

```text
apps/
  staff-web/       내부 직원 관리자
  hospital-web/    병의원 관리자
  user-web/        사용자 웹
packages/
  api-client/      브라우저 HTTP·CSRF·웹 세션 처리
  auth/            메모리 세션·권한·탭 간 알림
  types/           공통 API 응답·인증 타입
  ui-admin/        관리자 UI·테마·브라우저 UI 훅
```

직원 웹에 업무 화면이 가장 많이 구현되어 있습니다. 병의원 웹은 가입·인증·로그인·비밀번호 복구와 기본 계정 화면, 사용자 웹은 기본 로그인·계정 화면까지 있습니다. 의존성에 Echo/Pusher가 남아 있다는 이유로 사용자 채팅 화면이 구현됐다고 보지는 않습니다.

`ui-admin`은 React/Next 기반 웹 UI입니다. 사용자 웹에는 관리자 디자인을 강제하지 않으며, React Native에서 그대로 사용할 패키지도 아닙니다.

## 요청 흐름과 앱 착수 경계

웹의 기본 요청 흐름은 `페이지·Client → 앱 API wrapper → api-client/web → 동일 출처 /api/v1/{actor} → Next rewrite → Laravel`이다. 서버 응답은 도메인 mapper를 거쳐 화면에서 사용하고, 인증 복구·오류·캐시 무효화는 기존 공통 흐름에 연결한다.

[앱 착수 계획](mobile-app.md)에 제시한 `apps/user-mobile`과 디자인 토큰 패키지는 도입안이다. 현재 폴더가 아니며 RN 앱의 라우팅·상태 관리·빌드 방식은 최초 도입 PR에서 결정한다. 웹의 인증 저장 구현과 `ui-admin`은 네이티브 호환 패키지가 아니다.

## 새 코드는 어디에 두나

아래 경로는 각 앱의 루트 기준입니다.

| 위치                                                    | 담당하는 것                                 | 예시                                 |
| ------------------------------------------------------- | ------------------------------------------- | ------------------------------------ |
| `app/**/page.tsx`, `layout.tsx`                         | URL, metadata, params, 화면 연결            | 상세 ID를 Client에 전달              |
| `*Client.tsx`                                           | 페이지 상태, 초기 조회, 저장·이동 흐름 조립 | 등록 폼과 저장 버튼 연결             |
| `components/{domain}`                                   | 도메인 섹션·필터·테이블·모달 UI             | 병의원 계좌 입력 섹션                |
| `hooks/{domain}`                                        | React 상태·비동기 수명·도메인 작업          | 이벤트 미리보기 조회                 |
| `lib/{domain}`                                          | 타입·초기값·검증·응답 변환·query/payload    | `form.ts`, `list.ts`, `detail.ts`    |
| staff `components/common`, `hooks/common`, `lib/common` | 직원 앱 안에서 같은 의미로 쓰는 기능        | 권한 Guard, 목록 조회, 운영 히스토리 |
| `packages/*`                                            | 앱의 메뉴·도메인 규칙을 모르는 공통 기능    | 입력 UI, HTTP client                 |

`page.tsx`는 얇게 유지합니다. 재사용되거나 복잡한 도메인 요청은 `lib/{domain}/api.ts`로 옮길 수 있지만, 단순 API 한 번 호출하려고 계층을 추가할 필요는 없습니다. 순수 함수는 `lib`, React 수명이 필요한 코드는 `hooks`에 둡니다.

폼은 기본정보·미디어 같은 섹션 단위로, 목록은 필터·테이블 단위로 나눕니다. 줄 수를 줄이려고 입력 하나마다 파일을 만들지 않습니다.

## 공유할 범위

- 병의원·이벤트 등의 필드, endpoint, 권한명, 화면 용어를 알면 해당 앱·도메인에 둡니다.
- staff `common`은 모든 웹 공통이 아닙니다. 병의원 웹에서 상대 경로로 가져오지 않습니다.
- 후기·토크가 공유하는 댓글 처리는 `post-content` 범위로 유지합니다. 모든 도메인을 위한 공통 계층으로 넓히지 않습니다.
- 앱끼리 직접 import하거나 패키지에서 앱 코드를 import하지 않습니다. ESLint가 이 경계를 검사합니다.
- 공통 패키지는 `@beaulab/...` 공개 경로로 가져옵니다. `packages/*/src`를 직접 import하지 않습니다.

```tsx
import { InputField, Select } from "@beaulab/ui-admin/components/form";
import { useObjectUrl } from "@beaulab/ui-admin/hooks";
import { isApiSuccess } from "@beaulab/types";

// staff 화면의 HTTP 요청은 앱 wrapper 사용
import { api } from "@/lib/common/api";
```

관리자 공통 테마는 `@beaulab/ui-admin/styles/theme.css`입니다. 직원·병의원 웹은 Tailwind 뒤에서 이를 import합니다. 앱별 레이아웃·breakpoint·외부 라이브러리 CSS는 각 `globals.css`에 남깁니다. 직원 웹의 데스크톱 레이아웃 설정을 병의원 웹에 그대로 복사하지 않습니다.

인증 화면은 `@beaulab/ui-admin/layouts`의 `AuthLayout`과 `@beaulab/ui-admin/components/auth`의 `AuthFormPanel`, `SignInForm`, `PasswordResetRequestForm`, `PasswordResetForm`을 공유합니다. 앱에서는 브랜드 문구와 로그인·재설정 콜백만 연결합니다. 병의원 계정 생성의 이메일 인증은 병의원 도메인에 유지하고, 공개 경로 layout에서 같은 인증 레이아웃을 적용합니다. 직원 웹의 최소 데스크톱 폭은 직원 layout에서만 지정합니다.

패키지는 소스를 직접 export하고 Next의 `transpilePackages`로 처리합니다. 의존 패키지를 추가하면 해당 앱의 `package.json`과 Next 설정도 확인합니다.

## 참고하기 좋은 직원 화면

모든 파일을 외우기보다 맡은 업무와 가까운 화면 하나를 끝까지 따라가면 됩니다.

| 작업               | 시작 코드                                                                                                                        | 함께 볼 폴더                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| 목록·검색·URL 복원 | [일반회원 목록](<../apps/staff-web/app/(admin)/(pages)/(common)/user-manage/users/AccountUsersTableClient.tsx>)                  | `components/account-user`, `lib/account-user`           |
| 기본 등록·수정     | [공지 등록](<../apps/staff-web/app/(admin)/(pages)/(common)/notice-manage/notices/new/NoticesCreateFormClient.tsx>)              | `components/notice`, `lib/notice`                       |
| 큰 폼·파일·상태    | [병의원 수정](<../apps/staff-web/app/(admin)/(pages)/(hospital)/hospital-manage/hospitals/[id]/edit/HospitalEditFormClient.tsx>) | `components/hospital`, `hooks/hospital`, `lib/hospital` |
| 미리보기 포함 폼   | [이벤트 컴포넌트](../apps/staff-web/components/hospital-event)                                                                   | `hooks/hospital-event`, `lib/hospital-event`            |

경로의 `(admin)`, `(pages)`, `(common)`, `(hospital)`, `(beauty)`는 URL에 나타나지 않는 route group입니다. 예를 들어 이벤트 페이지는 `/ads-manage/events`, API 리소스는 `/hospital-events`로 서로 다릅니다. 기존 메뉴 URL을 API 이름에 맞춰 임의로 바꾸지 않습니다.

## Hospital Web 시작점

| 목적                  | 위치                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------- |
| 로그인                | [app/login](../apps/hospital-web/app/login)                                                                    |
| 초대 링크 가입        | [app/account/create](../apps/hospital-web/app/account/create)                                                  |
| 이메일 인증·가입 상태 | [hooks/account-hospital](../apps/hospital-web/hooks/account-hospital)                                          |
| 비밀번호 찾기·재설정  | [app/password](../apps/hospital-web/app/password)                                                              |
| 인증 후 공통 진입     | [app/(protected)/layout.tsx](<../apps/hospital-web/app/(protected)/layout.tsx>)                                |
| 세션 제공·조회        | [components/common](../apps/hospital-web/components/common), [hooks/common](../apps/hospital-web/hooks/common) |
| HTTP·세션 연결        | [lib/common](../apps/hospital-web/lib/common)                                                                  |

새 병의원 관리 화면은 `(protected)` 아래에 추가하고 `useHospitalSession`을 사용합니다. 세션 복구와 만료 감시를 페이지마다 중복 구현하지 않습니다. 로그인·가입·비밀번호 복구는 공개 경로로 유지합니다.

병의원 정보·의료진·이벤트 관리의 업무 화면은 이후 구현 대상입니다. 직원 웹의 관리자 권한·메뉴·대상 병의원 선택 로직을 복사하지 말고, 병의원 API의 로그인 계정 소유 범위를 기준으로 구성합니다. 계정과 병의원은 1:1입니다.
