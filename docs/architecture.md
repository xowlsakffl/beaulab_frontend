# 프론트 구조

## 스택과 실제 앱

pnpm 워크스페이스·Turbo 기반 모노레포이며 웹은 Next.js 16.1.6 App Router, React 19, TypeScript, Tailwind CSS 4를 사용합니다. 정확한 버전은 각 package.json과 잠금 파일을 따릅니다.

| 위치                            | 책임                                    |
| ------------------------------- | --------------------------------------- |
| `apps/staff-web`                | 직원 관리자. 업무 화면의 중심           |
| `apps/hospital-web`             | 병의원 계정·인증과 챗봇 SDK 호스트      |
| `apps/user-web`                 | 사용자 기본 인증·계정 화면              |
| `packages/api-client`           | HTTP·CSRF·웹 세션 요청                  |
| `packages/auth`                 | 주체별 메모리 세션·권한·탭 간 변경 신호 |
| `packages/types`                | 공통 API·인증 타입                      |
| `packages/ui-admin`             | 웹 관리자 UI·테마·브라우저 UI 훅        |
| `packages/hospital-chatbot-sdk` | 호스트 어댑터 기반 독립 위젯            |

별도 beauty-web·React Native 앱은 없습니다. 직원 뷰티 경로 중 제목만 출력하는 페이지가 있으므로 메뉴 존재를 기능 완성으로 보지 않습니다. SDK는 일반 공유 패키지와 달리 자체 빌드 산출물을 제공합니다.

## 화면 구성

| 코드 위치                                               | 책임                                       |
| ------------------------------------------------------- | ------------------------------------------ |
| `app/**/page.tsx`, `layout.tsx`                         | URL·metadata·params·레이아웃·Client 연결   |
| `*Client.tsx`                                           | 화면 상태·조회·저장·이동의 조립            |
| `components/{domain}`                                   | 업무 섹션·필터·표·모달                     |
| `hooks/{domain}`                                        | React 수명과 결합된 비동기·상태 처리       |
| `lib/{domain}`                                          | 타입·검증·query/payload·응답 변환·API 함수 |
| staff `components/common`, `hooks/common`, `lib/common` | 직원 앱에서 의미가 같은 기능               |

순수 변환은 lib, React 수명이 필요한 처리는 hooks에 둡니다. 단순 요청 하나를 위해 형식적인 계층을 늘리지 않습니다. 폼은 업무 섹션 단위로 나누고 입력 하나마다 파일을 만들지 않습니다.

## 요청 연결

```text
페이지 / Client
  → 앱 API wrapper
  → @beaulab/api-client/web
  → 같은 출처 /api/v1/{actor}
  → Next rewrite
  → Laravel API
```

서버 응답은 도메인 mapper로 화면 타입에 맞춥니다. API 응답을 임의 any로 바꾸거나 날짜·상태를 표시용 문자열에만 보존하지 않습니다. [데이터 접근](data-access.md)에서 요청 수명과 오류·캐시를 다룹니다.

## 공유 경계

앱끼리 직접 import하지 않습니다. 패키지에서 앱 코드, 패키지 내부 src 경로로의 우회 import도 하지 않습니다. 공개 `@beaulab/...` export를 사용합니다.

업무 필드·endpoint·permission·화면 메뉴를 아는 코드는 해당 앱·도메인에 둡니다. staff common을 병의원 웹의 전역 공통으로 간주하지 않습니다. 후기·토크 댓글은 post-content 범위의 공유이며 모든 도메인의 범용 CRUD가 아닙니다.

```tsx
import { InputField, Select } from "@beaulab/ui-admin/components/form";
import { useObjectUrl } from "@beaulab/ui-admin/hooks";
import { api } from "@/lib/common/api";
```

## 스타일 책임

[공통 테마](../packages/ui-admin/src/styles/theme.css)는 색·글자·기반 토큰, 각 앱 globals.css는 앱 레이아웃·breakpoint·외부 스타일을 담당합니다. 직원 웹의 최소 폭을 사용자·병의원 웹에 복사하지 않습니다.

인증 화면은 공통 AuthLayout·인증 폼을 사용하되 가입·초대 등 업무별 검증은 앱에 남깁니다. ui-admin은 DOM 기반 웹 UI로 네이티브 UI 패키지가 아닙니다.

## 탐색 기준

- [직원 메뉴](../apps/staff-web/components/common/sidebar-menu.tsx)
- [공통 컴포넌트](../apps/staff-web/components/common)
- [공통 훅](../apps/staff-web/hooks/common)
- [기능 지도](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/feature-map.md)
- [화면 흐름](screen-flows.md)
