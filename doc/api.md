# API와 인증

## 앱의 Client 사용

| 앱     | 화면에서 사용할 것                                                          |
| ------ | --------------------------------------------------------------------------- |
| 직원   | [lib/common/api.ts](../apps/staff-web/lib/common/api.ts)의 `api`            |
| 병의원 | [lib/common/api.ts](../apps/hospital-web/lib/common/api.ts)의 `hospitalApi` |
| 사용자 | [lib/api.ts](../apps/user-web/lib/api.ts)의 `userApi`                       |

각 wrapper는 `@beaulab/api-client/web`을 사용하며 baseURL과 계정 유형(actor)을 설정합니다. 화면에서 `fetch`로 호스트·인증 처리를 반복하거나 새 client를 매번 만들지 않습니다.

공통 응답 타입은 [packages/types/src/api.ts](../packages/types/src/api.ts)의 `ApiResponse<TData, TMeta>`입니다. 성공에는 `data`와 `meta`, 실패에는 `error.code`·`error.message`·`error.details`가 있습니다. `isApiSuccess(response)`로 분기한 뒤 데이터를 사용합니다. `traceId`는 서버 오류 추적에 사용합니다.

API DTO를 긴 속성 체인으로 렌더링하지 말고 도메인 mapper에서 행·상세·폼 형태로 바꿉니다. 상태 코드가 필요한 공개 링크 검증 등에는 `rawWithResponse`를 사용합니다.

요청 제한 시간은 읽기 30초, 변경 60초, FormData 업로드 120초입니다. 필요한 호출만 `timeoutMs`로 조정합니다. `ApiRequestTimeoutError`의 `mayHaveCommitted`가 true이면 서버 처리가 완료됐을 수 있으므로 자동 재전송하지 말고 해당 리소스의 최신 상태를 조회합니다. 사용자 취소는 `ApiRequestCanceledError`로 구분합니다.

## 웹 인증 흐름

```text
브라우저 → 동일 출처 /api/v1/{actor}
        → Next rewrite → Laravel API
        ← 세션 쿠키 / 프로필 / 권한
```

- 세 웹 모두 서버 세션을 사용합니다. 로그인 토큰·프로필·권한을 localStorage/sessionStorage에 저장하지 않습니다.
- client가 쿠키 전송, `X-Beaulab-Client: web`, 변경 요청의 CSRF 헤더를 처리합니다.
- CSRF 토큰과 프로필은 메모리에만 보관합니다. 새로고침·새 창에서는 서버에서 복구하며 동시 복구 요청을 합칩니다.
- `createWebSession`이 로그인·복구·로그아웃을 공유합니다. 앱별 wrapper가 이동 경로와 오류 UX를 담당합니다.
- 인증·개인화 응답을 Next/HTTP 공유 캐시에 넣지 않습니다. 직원 목록·옵션의 제한된 메모리 캐시는 세션 변경 시 폐기합니다.
- 로그인·로그아웃·세션 제거 시 이전 계정 캐시를 비우고 탭 간 변경을 알립니다. 로그아웃 통신 실패를 성공으로 처리하지 않습니다.
- 병원 웹 보호 화면은 `HospitalSessionProvider`와 `useHospitalSession`을 사용합니다. 가입·로그인·재설정은 공개 화면입니다.
- 직원 재설정 링크의 최초 서버 검증은 기존 server-only 모듈을 사용합니다. 브라우저 쿠키를 서버 간 요청에 복사하지 않습니다.

**세션 유효기간은 백엔드 `config/web_auth.php`의 설정**입니다. 현재 기본값은 직원·병원 미사용 2시간/최대 24시간, 사용자 미사용 7일/최대 30일입니다. 실제 배포 환경변수가 우선하며, 프론트가 독자적으로 연장하지 않습니다. 사용자 활동은 activity 요청에 반영하되 메뉴 배지 polling으로 만료를 연장하지 않습니다.

웹용 client는 쿠키·CSRF 전용입니다. React Native의 토큰 저장·인증 구현에 그대로 사용하지 않습니다. 사용자 앱의 현재 토큰 계약과 미결정 수명 정책은 [네이티브 인증과 API 계약](mobile-app.md#6-네이티브-인증과-api-계약)을 확인합니다. 보안 적용 범위와 운영 검증 공백은 [보안 적용 현황](security-status.md)에서 관리합니다.

## 오류와 재시도

| 상황                      | 처리                                                      |
| ------------------------- | --------------------------------------------------------- |
| 401                       | 보호 요청은 앱 wrapper의 세션 제거·로그인 이동 사용       |
| 419 / `CSRF_MISMATCH`     | CSRF 오류. 토큰 캐시를 폐기하고 다음 요청에서 재발급      |
| 초대·재설정 링크 만료     | 공개 인증 helper에서 별도 판단. CSRF 오류와 혼동하지 않음 |
| 검증 실패                 | 서버 메시지를 기본으로 도메인 필드 오류에 매핑            |
| 429                       | 요청 제한으로 안내. 자동 재전송하지 않음                  |
| `ApiRequestCanceledError` | 교체·이탈로 취소된 요청. 일반 오류 안내와 구분            |
| GET 시간 초과             | 오류 상태로 종료. 무한 로딩으로 남기지 않음               |

로그인 이동이 부적절한 공개 인증 요청에는 `skipUnauthorizedHandler`를 명시합니다. 응답의 HTTP 상태만 보고 모든 419를 링크 만료 화면으로 보내지 않습니다.

GET은 기본 30초 제한이며 필요하면 `timeoutMs`로 조정합니다. 저장·환불·발송 등 변경 요청은 기본 타임아웃과 자동 재시도가 없습니다. 실패 응답을 받지 못했다고 서버 처리가 실패한 것은 아닙니다.

`latestKey`는 같은 actor/baseURL 안에서 이전 동일 키 요청을 취소합니다. 다른 화면의 요청과 충돌하지 않는 키를 사용하고, 목록에서는 `useListData`의 요청 수명과 함께 관리합니다.

## 조회 캐시와 저장 후 갱신

직원 앱의 관련 코드:

- [list-data-cache.ts](../apps/staff-web/lib/common/list-data-cache.ts): 목록 결과
- [request-cache.ts](../apps/staff-web/lib/common/request-cache.ts): 옵션·진행 중 요청 공유
- [cache-invalidation.ts](../apps/staff-web/lib/common/cache-invalidation.ts): 범위별 무효화
- [mutation-effects.ts](../apps/staff-web/lib/common/mutation-effects.ts): 변경 API → 영향받는 조회 범위

목록 기본 TTL은 30초이며 캐시된 화면도 서버에서 최신 데이터를 확인합니다. 검색형 옵션은 기본 5분이며 각 캐시의 크기 제한을 지킵니다. 캐시 키에는 검색·필터 등 결과를 바꾸는 조건을 포함합니다.

변경 성공 시 앱 wrapper가 관련 namespace/scope만 무효화합니다. 환불은 충전금 내역과 병의원 잔액, 신고 처리는 원본 콘텐츠와 회원 상태처럼 도메인 간 영향을 명시합니다. 메모·초대 메일·임시 업로드 때문에 모든 목록을 비우지 않습니다.

새 변경 endpoint를 추가하면 `mutation-effects.ts`도 확인합니다. 분류되지 않은 요청은 현재 전체 무효화로 처리됩니다. 페이지에서 메뉴 배지 refresh 이벤트를 중복 발행하지 않습니다.

조회는 시작 당시의 캐시 세대와 완료 시점의 세대를 비교합니다. 저장·로그아웃 이전에 시작한 응답이 새 캐시를 되살리면 안 됩니다. 컴포넌트마다 독립 `Map`을 만들지 말고 등록된 캐시를 사용합니다.

## 중복 실행 방지

충전금 지급·회수·환불·처리, 안내 문자 등은 [usePersistentIdempotencyKeys](../apps/staff-web/hooks/common/usePersistentIdempotencyKeys.ts)를 사용합니다.

1. 업무 대상·금액·사유 등 같은 요청을 식별할 안정적인 signature를 만듭니다.
2. `getOrCreate(signature)`로 받은 멱등 키를 기존 도메인 요청 방식에 맞춰 전송합니다.
3. 응답 유실·네트워크 오류·모달 닫기만으로 키를 지우지 않습니다.
4. 서버 성공 응답을 확인했을 때만 `confirm(signature)`를 호출합니다.

키는 같은 탭의 sessionStorage에 유지됩니다. 접근이 막히면 현재 페이지 메모리로 대체합니다. 이는 인증정보 저장과는 별개입니다. 서버도 키뿐 아니라 payload 일치를 검증해야 하며, 버튼 비활성화만으로 중복 처리를 보장할 수 없습니다.

## 권한과 메뉴

직원 웹의 기준 파일:

- [route-permissions.ts](../apps/staff-web/lib/common/routing/route-permissions.ts): 정적·동적 경로 권한
- [guard.tsx](../apps/staff-web/components/common/guard.tsx): 세션 복구와 접근 보호
- [sidebar-menu.tsx](../apps/staff-web/components/common/sidebar-menu.tsx): 권한 기반 메뉴 구성

새 페이지에는 경로 권한을 먼저 매핑하고 필요한 메뉴를 연결합니다. 매핑이 없으면 접근을 거절하는 fail-closed 방식입니다. 메뉴를 숨기는 것만으로 경로가 보호되지는 않습니다. 메뉴가 없는 직접 접근 경로도 권한이 필요합니다.

조회·등록·수정·상태 변경 권한은 별개입니다. 단순히 `admin`이라는 역할명으로 상태 변경을 허용하지 말고 반환된 permission과 해당 도메인의 기존 액션 기준을 사용합니다. 권한 없는 상태 변경 컨트롤은 현재 상태 표시로 대체합니다. 요청 전송·비밀번호 재설정 등 조건부 비활성화 UI는 해당 도메인 기준을 유지합니다.

최종 인가와 병원 소유권 검증은 서버 책임입니다. 프론트의 프로필·권한·병원 ID를 인증 증표로 취급하지 않습니다.

## 다운로드와 민감 정보

직원 파일 다운로드는 `api.ts`의 `downloadFile`을 사용합니다. 동일 출처 staff API에만 쿠키·웹 요청 헤더를 보내고, 외부 미디어에는 인증정보를 보내지 않습니다. 파일명은 `Content-Disposition`을 우선합니다.

비밀번호, 인증번호, 초대·재설정 토큰, 쿠키, 전체 개인정보 응답을 console이나 분석 도구에 기록하지 않습니다. 장애 공유에는 요청 경로·HTTP 상태·오류 코드·`traceId`를 사용하고 민감한 query와 payload는 제거합니다.
