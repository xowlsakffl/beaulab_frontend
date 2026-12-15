# 뷰랩 | 직원·병원 관리자와 사용자 웹

병원은 시술 정보를 등록하고 상담에 응대합니다. 내부 직원은 여러 병원의 등록 요청을 검수하고 광고와 콘텐츠 노출을 관리합니다. 같은 정보를 다루더라도 서로 할 수 있는 일이 달라, **직원 관리자·병원 관리자·사용자 웹을 세 개의 Next.js 앱으로 분리했습니다.**

[전체 프로젝트와 화면](https://lupusportfolio.com/#projects) · [Laravel 백엔드](https://github.com/xowlsakffl/beaulab_backend)

**Next.js · React · TypeScript · pnpm Workspaces · GitHub Actions**

## 맡은 일

기존 앱과 관리자 화면, 서버를 분석해 리뉴얼을 기획했습니다. 사용자별 메뉴와 권한, 검수 기준을 정리하고 화면에 필요한 데이터부터 API와 관리자 웹, AWS 개발 서버와 배포 자동화까지 직접 설계하고 구축했습니다.

예전에는 홈 배너나 카테고리 순서를 바꾸기 위해 앱을 다시 배포해야 했습니다. 운영자가 관리자 웹에서 노출할 콘텐츠와 순서를 정하면 앱이 API로 최신 설정을 받아 표시하도록 바꿨습니다.

## 역할마다 다른 화면

| 앱 | 주요 기능 |
| --- | --- |
| [직원 관리자](apps/staff-web) | 병의원·의료진·동영상 검수, 이벤트 승인과 광고 편성, 상담 신청과 신고 처리, 충전금·통계, 배너·검색·카테고리 관리 |
| [병원 관리자](apps/hospital-web) | 소속 병원과 의료진 프로필, 검수 결과와 알림, 이벤트 등록, 광고 신청, 상담 응대, 견적과 거래 내역 확인 |
| [사용자 웹](apps/user-web) | 사용자용 서비스의 웹 버전으로 로그인과 내 계정 화면을 구현했습니다. 병원 탐색·지도·상담 등 모바일 앱 기능은 [사용자 API](https://github.com/xowlsakffl/beaulab_backend/blob/master/app/Modules/User/routes/api_user.php)에서 확인할 수 있습니다. |

## 병원 관리자 화면

| 광고 위치와 단가 선택 | 이벤트별 신청·확인율 | 충전금 거래 내역 |
| :---: | :---: | :---: |
| [![광고 등록](https://lupusportfolio.com/src/beaulab/gallery/thumb/hospital-ads-manage-event-ads-new.webp?v=full2)](https://lupusportfolio.com/src/beaulab/gallery/hospital-ads-manage-event-ads-new.jpg?v=full2) | [![이벤트 성과](https://lupusportfolio.com/src/beaulab/gallery/thumb/hospital-consultation-manage-event-performance.webp?v=full2)](https://lupusportfolio.com/src/beaulab/gallery/hospital-consultation-manage-event-performance.jpg?v=full2) | [![충전금 내역](https://lupusportfolio.com/src/beaulab/gallery/thumb/hospital-wallet-manage-history.webp?v=full2)](https://lupusportfolio.com/src/beaulab/gallery/hospital-wallet-manage-history.jpg?v=full2) |

각 이미지를 누르면 포트폴리오에 공개한 원본 화면이 열립니다. 이 저장소의 병원 웹 소스에는 계정·프로필·의료진·알림 화면이 포함되어 있으며, 위 세 화면은 이후 구현한 기능입니다.

## 화면과 API를 함께 설계한 사례

**병원 정보 변경**

병원이 공개 프로필 수정을 요청하면 직원은 기존 값과 요청한 값을 비교해 승인하거나 반려합니다. 승인 전까지 기존 정보는 그대로 유지합니다. 병원 내부에서만 쓰는 운영 정보는 검수 없이 바로 저장하도록 나눴습니다.

**이벤트 등록과 광고 신청**

이벤트의 공개 승인과 유료 광고 예약을 구분했습니다. 병원은 승인된 이벤트를 선택하고 광고 위치와 기간을 지정합니다. 서버에서 이벤트 유효기간, 예약 가능 여부와 잔액을 확인하고 직원은 광고 편성 화면에서 노출 일정을 관리합니다.

**상담 확인과 비용 처리**

병원이 신청을 처음 확인할 때만 비용이 발생합니다. 확인하기 전에는 연락처가 목록과 내려받은 파일에도 포함되지 않도록 서버에서 제한했습니다. 담당자는 신청 내역과 충전금 거래를 대조해 비용이 발생한 시점을 확인할 수 있습니다.

## 공통 구조와 배포

- **[권한 처리](packages/auth/src/permission.ts)**: 직원별 권한에 따라 메뉴와 화면 접근을 구분했습니다. 실제 데이터 접근은 백엔드에서 직원 권한과 병원 소속을 다시 검증합니다.
- **[API 클라이언트](packages/api-client/src/client.ts)**: 인증과 오류 처리를 공통화하고, 검색 조건이나 화면이 바뀌면 이전 요청을 취소할 수 있게 했습니다.
- **[공통 UI](packages/ui-admin)와 [타입](packages/types)**: 반복되는 관리자 화면 요소와 데이터 형식은 패키지로 공유하고, 각 앱은 해당 역할의 업무 규칙과 화면을 담당합니다.
- **배포**: 웹과 API가 함께 바뀌는 경우 변경 요청에 호환 조건과 배포 순서를 기록했습니다. GitHub Actions로 검사를 통과한 버전을 AWS 개발 환경에 배포하도록 구성했습니다.

### 공개 코드 살펴보기

[직원 메뉴 구성](apps/staff-web/components/common/sidebar-menu.tsx) · [직원 대시보드](apps/staff-web/components/dashboard/DashboardPageClient.tsx) · [의료진 프로필](apps/hospital-web/components/doctor/DoctorProfilePage.tsx) · [사용자 계정](apps/user-web/app/UserAccountPageClient.tsx)
