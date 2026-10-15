# 실행과 검증

## 기본 실행

[루트 package.json](../package.json)의 pnpm 버전과 잠금 파일을 사용합니다. 앱별 Next 설정에서 API rewrite와 transpilePackages를 확인합니다.

```bash
pnpm install --frozen-lockfile
pnpm --filter staff-web dev
pnpm --filter hospital-web dev
pnpm --filter user-web dev
```

각 명령은 필요한 앱만 실행합니다. 기본 포트는 직원 3000, 병의원 3002, 사용자 3001입니다. 기존 서버를 임의 종료하지 않습니다. SDK를 사용하는 환경은 SDK 빌드 산출물이 필요한지 확인합니다.

서버 API_URL은 rewrite 대상, NEXT_PUBLIC_API_URL은 브라우저에서 접근하는 미디어 등의 공개 주소 용도입니다. 비밀값을 NEXT_PUBLIC 변수에 넣지 않습니다. 실제 설정은 각 앱의 Next 설정과 env 예시를 따릅니다.

백엔드는 [로컬 실행](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/operations/local-development.md), 샘플은 [개발 데이터](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/operations/development-data.md)를 참고합니다. 프론트 실행을 위해 업무 DB를 초기화하지 않습니다.

## 자동 검사

변경한 앱에 먼저 적용합니다.

```bash
pnpm --filter staff-web lint
pnpm --filter staff-web typecheck
pnpm --filter staff-web build
```

공통 패키지·여러 앱 변경은 전체 lint·typecheck·build가 필요합니다. 프론트에는 테스트 파일·테스트 러너·테스트 전용 의존성을 추가하지 않는 정책을 유지합니다. 자동 회귀 테스트가 없다는 한계를 보고하고 수동 확인을 실제로 수행합니다.

전체 format은 기존 사용자 변경까지 건드릴 수 있으므로 변경 파일만 포맷합니다. 문서만 변경하면 링크·참조 확인과 해당 Markdown 포맷 검사로 충분합니다.

## 필수 수동 확인

| 영역      | 확인                                                               |
| --------- | ------------------------------------------------------------------ |
| 인증      | 로그인·새로고침·로그아웃 실패·다중 탭·계정 교체·만료               |
| 권한      | 메뉴 숨김, 직접 URL, 상세·등록·수정·상태·파일·모달, 권한 회수      |
| 목록      | 초기/배경 로딩, 빈 결과, 오류, 필터 즉시 적용, 검색 제출, 뒤로가기 |
| 요청 경쟁 | 느린 이전 응답, 빠른 조건 변경, 저장 중 재조회, 화면 이탈          |
| 폼        | 기존값·기존 이미지 유지, 필드 오류, 중복 저장, 서버 버전 충돌      |
| 미디어    | 선택·교체·삭제·대표·순서, 원본·서명 만료·없는 이미지               |
| 알림      | 직원별 숫자·행 강조·상세 읽음·새 알림 동시 도착                    |
| 실시간    | 큐·소켓 정상과 단절 복구, 메시지 순번·재시도                       |
| 레이아웃  | 필터 넘침, 긴 이름, 표 헤더·마지막 보더, 모달·드롭다운 레이어      |

직원 웹은 실제 지원 폭에서 확인하고 병의원 웹·SDK는 모바일 폭도 확인합니다. 브라우저 확인용 계정은 승인된 개발 계정만 사용하며 실제 발송·환불·데이터 삭제를 UI 검증에 섞지 않습니다.

## 성능과 디스크

네트워크·서버 처리·변환·React 렌더·이미지·차트 레이아웃을 분리 측정합니다. 개발 최초 컴파일 지연을 운영 성능으로 평가하지 않습니다. 큰 모달·차트 분할은 실제 비용이 있을 때 검토하고 근거 없는 memo를 늘리지 않습니다.

Turbo 출력 캐시는 개발용 .next/cache·.next/dev를 제외하는 현재 설정을 유지합니다. 반복 검증 시 기존 캐시를 읽고 새 아카이브를 쓰지 않으려면 다음을 사용할 수 있습니다.

```bash
pnpm exec turbo run lint typecheck build --cache=local:r --concurrency=2
```

캐시 정리 전 실제 경로·진행 중 쓰기를 확인합니다. .turbo/cache 같은 재생성 가능한 결과와 DB·업로드·소스·미커밋 변경을 구분합니다. WSL 가상 디스크를 줄이려고 소스나 업로드를 지우지 않습니다.

## 보고 기준

검사 명령·성공/실패, 수동으로 확인한 역할·화면·흐름, 확인하지 못한 범위를 분리합니다. 린트·타입 통과를 실시간·세션 경쟁·권한 전체 검증으로 대신하지 않습니다. 운영 TLS·쿠키·외부 서비스·실제 모바일 앱은 별도 환경 검증입니다.
