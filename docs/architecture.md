# 프론트 구조

## 스택과 실제 앱

pnpm 워크스페이스·Turbo 기반 모노레포이며 웹은 Next.js 16.1.6 App Router, React 19, TypeScript, Tailwind CSS 4를 사용합니다. 정확한 버전은 각 package.json과 잠금 파일을 따릅니다.

| 위치                            | 책임                                                         |
| ------------------------------- | ------------------------------------------------------------ |
| `apps/staff-web`                | 직원 관리자. 업무 화면의 중심                                |
| `apps/hospital-web`             | 병의원 관리자 기본 레이아웃·본인 정보·인증과 챗봇 SDK 호스트 |
| `apps/user-web`                 | 사용자 기본 인증·계정 화면                                   |
| `packages/api-client`           | HTTP·CSRF·웹 세션 요청                                       |
| `packages/auth`                 | 주체별 메모리 세션·권한·탭 간 변경 신호                      |
| `packages/types`                | 공통 API·인증 타입                                           |
| `packages/ui-admin`             | 웹 관리자 UI·테마·브라우저 UI 훅                             |
| `packages/hospital-chatbot-sdk` | 호스트 어댑터 기반 독립 위젯                                 |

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

직원·병의원 웹은 `ui-admin`의 `AdminShell`, `AppSidebar`, `AppHeader`, `ListBoard`를 공유합니다. 메뉴·사용자 정보·업무 상태는 각 앱에서 props로 전달합니다. 두 관리자 앱은 같은 데스크톱 배치와 최소 본문 폭을 사용하며, 좁은 창에서도 좌측 메뉴를 유지하고 본문을 가로 스크롤합니다. 모바일 메뉴·드로어로 전환하지 않습니다. 직원 대시보드 등 폭 예외는 호출부에서 명시합니다.

병의원 웹의 `(protected)/layout.tsx`는 `HospitalSessionProvider`와 `HospitalAdminShell`을 사용하고 보호 레이아웃에서 챗봇을 한 번 마운트합니다. 홈·병의원 관리 메뉴와 헤더 프로필의 계정 정보 경로를 분리하고, 페이지 접근은 서버의 `profile.access.capabilities`와 `mode`로 판정합니다. 의료진 프로필은 정상 이용에서만 열 수 있는 준비 화면이며 API는 아직 연결하지 않았습니다. 공통 사이드바가 메뉴 아이콘을 20px로 고정합니다. 직원 앱 컴포넌트를 직접 가져오지 않습니다.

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

[공통 테마](../packages/ui-admin/src/styles/theme.css)는 색·글자·기반 토큰을 담당하고, [관리자 스타일](../packages/ui-admin/src/styles/admin-shell.css)은 데스크톱 breakpoint·셸·메뉴·게시판을 담당합니다. 직원·병의원 앱 globals.css에서 두 파일을 패키지의 공개 경로로 가져옵니다. 사용자 웹에는 관리자 스타일을 적용하지 않습니다. 각 앱 globals.css에는 앱 전용 조합·외부 스타일만 둡니다. 기존 `staff-list-board` 클래스명은 호환성을 위해 유지하지만 스타일과 `ListBoard` 구현은 ui-admin 소유입니다.

인증 화면은 공통 AuthLayout·인증 폼을 사용하되 가입·초대 등 업무별 검증은 앱에 남깁니다. ui-admin은 DOM 기반 웹 UI로 네이티브 UI 패키지가 아닙니다.

병의원 프로필의 필드·수정 상태·메뉴별 multipart payload는 hospital-web의 `components/hospital-profile`, `hooks/hospital-profile`, `lib/hospital-profile.ts`에 둡니다. 주소 검색 훅과 원본 보기·이미지 없음·오류 안내는 업무 API에 의존하지 않으므로 ui-admin 공개 경로에서 공유합니다. 기존 직원 앱의 해당 경로는 재export로 호환성을 유지합니다. 서버 데이터와 편집 중 입력값을 분리하며, 선택 메뉴의 변경 확인값(revision)으로 오래된 화면의 덮어쓰기를 막습니다.

병의원 정보 검수와 운영 정보 즉시 저장의 분기는 hospital-web에, 직원의 요청 목록·처리 상태는 staff-web의 HospitalProfileChangesModal에 둡니다. 변경 전/후 텍스트·파일 비교표는 업무 API를 모르는 ui-admin `ChangeComparisonTable`로 공유합니다. 이미지 미리보기는 공통 모달, PDF 등 파일은 원본 링크를 사용합니다. 검수 상태 전환·소유권·승인 충돌 판정은 백엔드 계약이며 공통 UI에 넣지 않습니다.

직원·병의원 알림의 드롭다운·탭·행 아이콘·빈 상태·표 컬럼은 ui-admin의 `NotificationInbox`에서 공유합니다. 기간/유형 필터인 `NotificationListFilters`는 직원 알림 목록에서만 사용하며 병의원 목록에는 두지 않습니다. 앱별 알림을 표시용 `NotificationItemView`로 변환하되 API 호출·수신 자격·읽음 처리·상세 이동·실시간 연결은 각 앱의 Provider와 훅에 남깁니다. 순수 날짜 필터 변환도 ui-admin에서 공유하며 직원 앱의 기존 import 경로는 재export로 유지합니다.

진료시간 입력(`WeeklyHoursInput`), 선택 태그·그룹 목록(`GroupedTagSelect`), 이미지 업로드 칸(`ImageUploadPreviewCard`)은 ui-admin의 표시 컴포넌트입니다. 카테고리 조회·사용 가능 판정·최대 선택 수·저장 요청은 각 앱에 남기고 UI에는 값과 콜백만 전달합니다. `InlineFileSelect`의 아이콘 액션은 선택 옵션이며 기존 직원 화면의 기본 버튼 표현은 유지합니다.

## 탐색 기준

- [직원 메뉴](../apps/staff-web/components/common/sidebar-menu.tsx)
- [공통 컴포넌트](../apps/staff-web/components/common)
- [공통 훅](../apps/staff-web/hooks/common)
- [기능 지도](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/feature-map.md)
- [화면 흐름](screen-flows.md)
