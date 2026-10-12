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
- 세션 복구의 401은 로그인으로 이동하고, 그 외 실패는 서버 오류 메시지를 유지합니다. 직원 Guard의 `다시 확인`은 세션 조회만 재시도하며 저장 요청을 재전송하지 않습니다. 복구 성공 시 이전 오류를 해제합니다.
- 인증·개인화 응답을 Next/HTTP 공유 캐시에 넣지 않습니다. 직원 목록·옵션의 제한된 메모리 캐시는 세션 변경 시 폐기합니다.
- 로그인·로그아웃·세션 제거 시 이전 계정 캐시를 비우고 탭 간 변경을 알립니다. 로그아웃 통신 실패를 성공으로 처리하지 않습니다.
- 병의원 웹 보호 화면은 `HospitalSessionProvider`와 `useHospitalSession`을 사용합니다. 가입·로그인·재설정은 공개 화면입니다.
- 직원 재설정 링크의 최초 서버 검증은 기존 server-only 모듈을 사용합니다. 브라우저 쿠키를 서버 간 요청에 복사하지 않습니다.

**세션 유효기간은 백엔드 `config/web_auth.php`의 설정**입니다. 현재 기본값은 직원·병의원 미사용 2시간/최대 24시간, 사용자 미사용 7일/최대 30일입니다. 실제 배포 환경변수가 우선하며, 프론트가 독자적으로 연장하지 않습니다. 사용자 활동은 activity 요청에 반영하되 메뉴 배지 polling으로 만료를 연장하지 않습니다.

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

카테고리 선택 목록은 `category-selector.ts`를 사용하며, 여러 상태를 조회할 때 `status=ACTIVE,INACTIVE`처럼 CSV로 전달합니다. 같은 키를 반복하는 `status=ACTIVE&status=INACTIVE` 형식은 PHP에서 마지막 값만 남으므로 사용하지 않습니다.

변경 성공 시 앱 wrapper가 관련 namespace/scope만 무효화합니다. 환불은 충전금 내역과 병의원 잔액, 신고 처리는 원본 콘텐츠와 회원 상태처럼 도메인 간 영향을 명시합니다. 메모·초대 메일·임시 업로드 때문에 모든 목록을 비우지 않습니다.

새 변경 endpoint를 추가하면 `mutation-effects.ts`도 확인합니다. 분류되지 않은 요청은 현재 전체 무효화로 처리됩니다. 페이지에서 메뉴 배지 refresh 이벤트를 중복 발행하지 않습니다.

조회는 시작 당시의 캐시 세대와 완료 시점의 세대를 비교합니다. 저장·로그아웃 이전에 시작한 응답이 새 캐시를 되살리면 안 됩니다. 컴포넌트마다 독립 `Map`을 만들지 말고 등록된 캐시를 사용합니다.

## 중복 실행 방지

충전금 지급·회수·환불·처리, 안내 문자 등은 [usePersistentIdempotencyKeys](../apps/staff-web/hooks/common/usePersistentIdempotencyKeys.ts)를 사용합니다.

1. 업무 대상·금액·사유 등 같은 요청을 식별할 안정적인 signature를 만듭니다.
2. `await getOrCreate(signature)`로 받은 멱등 키를 기존 도메인 요청 방식에 맞춰 전송합니다. 요청 내용은 SHA-256 지문으로 저장하고 직원 ID를 구분합니다.
3. 응답 유실·네트워크 오류·모달 닫기만으로 키를 지우지 않습니다.
4. 서버 성공 응답을 확인했을 때만 `confirm(idempotencyKey)`를 호출합니다. 정리 실패로 서버의 성공 결과를 실패 처리하거나 새 키로 재전송하지 않습니다.

키는 같은 탭의 sessionStorage에 유지됩니다. 저장소 사용이 막히면 새 요청을 중단합니다. 결과가 불확실한 키는 로그아웃·시간 만료·개수 제한으로 교체하지 않습니다. 구버전의 직원 정보 없는 항목은 지문으로 보정하되 자동 재요청을 차단하고 처리 내역 확인을 안내합니다. 탭 저장소가 사라진 뒤의 재요청은 서버 처리 내역 확인이 필요합니다. 서버도 키뿐 아니라 payload 일치를 검증해야 하며, 버튼 비활성화만으로 중복 처리를 보장할 수 없습니다.

## 권한과 메뉴

직원 웹의 기준 파일:

- [route-permissions.ts](../apps/staff-web/lib/common/routing/route-permissions.ts): 정적·동적 경로 권한
- [guard.tsx](../apps/staff-web/components/common/guard.tsx): 세션 복구와 접근 보호
- [sidebar-menu.tsx](../apps/staff-web/components/common/sidebar-menu.tsx): 권한 기반 메뉴 구성

새 페이지에는 경로 권한을 먼저 매핑하고 필요한 메뉴를 연결합니다. 매핑이 없으면 접근을 거절하는 fail-closed 방식입니다. 메뉴를 숨기는 것만으로 경로가 보호되지는 않습니다. 메뉴가 없는 직접 접근 경로도 권한이 필요합니다.

조회·등록·수정·상태 변경 권한은 별개입니다. 단순히 `admin`이라는 역할명으로 상태 변경을 허용하지 말고 반환된 permission과 해당 도메인의 기존 액션 기준을 사용합니다. 권한 없는 상태 변경 컨트롤은 현재 상태 표시로 대체합니다. 요청 전송·비밀번호 재설정 등 조건부 비활성화 UI는 해당 도메인 기준을 유지합니다.

최종 인가와 병의원 소유권 검증은 서버 책임입니다. 프론트의 프로필·권한·병의원 ID를 인증 증표로 취급하지 않습니다.

## 다운로드와 민감 정보

직원 파일 다운로드는 `api.ts`의 `downloadFile`을 사용합니다. 동일 출처 staff API에만 쿠키·웹 요청 헤더를 보내고, 외부 미디어에는 인증정보를 보내지 않습니다. 파일명은 `Content-Disposition`을 우선합니다.

비밀번호, 인증번호, 초대·재설정 토큰, 쿠키, 전체 개인정보 응답을 console이나 분석 도구에 기록하지 않습니다. 장애 공유에는 요청 경로·HTTP 상태·오류 코드·`traceId`를 사용하고 민감한 query와 payload는 제거합니다.

## 병의원 챗봇 실시간 연결

직원·병의원 웹은 각각의 `.env.local`에 `NEXT_PUBLIC_REVERB_APP_KEY`,
`NEXT_PUBLIC_REVERB_HOST`, `NEXT_PUBLIC_REVERB_PORT`, `NEXT_PUBLIC_REVERB_SCHEME`을 설정한다.
앱 키는 백엔드 `REVERB_APP_KEY`와 같아야 한다. `REVERB_APP_SECRET`은 프론트에 넣지 않는다.
로컬 예시는 호스트 `localhost`, 포트 `8080`, 스킴 `http`이며 운영 HTTPS 화면은 WSS 설정을 사용한다.
공개 환경변수 변경 후 개발 서버 재시작 또는 운영 빌드 재생성이 필요하다.

채널 인증은 로그인과 같은 Next rewrite 경로인 `/api/v1/{staff|hospital}/broadcasting/auth`로 보낸다.
웹 세션 쿠키, `X-Beaulab-Client: web`, 해당 Actor의 CSRF 토큰이 필요하다.
소켓 연결과 비공개 채널 구독 성공 후 실시간으로 처리하고, 연결 장애 중에만 10초 보조 조회를 사용한다.
API 서버 외에 백엔드 Reverb와 `hospital-chatbot` 큐 소비자가 실행 중이어야 한다.
연결 성공 표시는 워커 정상 여부까지 보장하지 않으므로 배포 시 양방향 실제 송수신도 확인한다.

병의원 온라인 표시는 로그인한 병의원관리자 탭이 화면에 보이고 presence 채널에 접속한 상태를 기준으로 한다.
채팅창 열림 여부와 무관하며 다른 탭 이동·최소화 시 채널을 나간다.
같은 병의원의 활성 탭이 하나라도 있으면 온라인을 유지하고, 마지막 접속이 나가면 8초 유예 후 오프라인으로 표시한다.
페이지의 `no-referrer` 정책과 무관하게 채널 인증 요청은 기존 API처럼 `referrerPolicy: "strict-origin"`을 지정한다.
서버의 출처 검증을 제거하거나 페이지 전체의 개인정보 보호 정책을 완화하지 않는다.

### 상담 운영 관리와 문구

메뉴는 `병의원 상담`, `Q&A 관리`, `상담 운영 관리`이며 기존 URL은 유지한다.
운영 관리의 안내 문구·매크로는 직원 `/hospital-chatbot/message-settings` GET/PUT으로 저장하고, 운영시간과 독립적으로 처리한다.
첫 안내는 병의원 availability의 `welcome_message`를 SDK가 일반 텍스트로 표시한다. 설정은 다음 조회·위젯 재열기에 반영되며, 기존 메시지는 변경하지 않는다.
연결 인사의 `{상담원명}` 치환과 발송은 서버에서 처리한다. 프론트에서 자동 전송을 중복 호출하지 않는다.
상담창은 저장된 매크로를 조회하며 창 포커스 복귀 시 갱신한다. `#명령어` 입력 또는 답변 버튼으로 고르고, Enter는 후보를 입력창에 삽입만 한다. 실제 전송은 별도 전송 동작이다. 한글 조합 중 Enter와 Shift+Enter는 전송하지 않는다.
명령어는 중복 없이 30자, 문구는 2,000자, 총 50개까지다. 조회 실패 시 하드코딩된 답변으로 대체하지 않고 재시도를 제공한다.

### Q&A 대화형 단계

- Q&A 관리는 폴더 사이드바 없이 게시판에서 계층을 표시한다. 등록·수정은 `parent_id`를 선택하며 null은 최상위다.
- 게시판 내부 상단 대분류 버튼은 최상위 Q&A에서 구성한다. `root_id`는 해당 최상위와 하위를 필터링하며 URL에도 유지한다. 게시판은 `all=1`로 전체 목록을 조회하고 페이지네이션 없이 표시한다. 노출 상태는 CSV 다중 선택이며 단계 배지 대신 들여쓰기와 하위 행 회색 배경을 사용한다.
- 왼쪽 손잡이는 행 위·아래로 순서를, 행 가운데로 상위 항목을 변경한다. 기존 수정 API에 `parent_id`, `position`(이동 항목을 제외한 형제 목록의 0 기반 위치)을 보낸다. Alt+위·아래는 순서, Alt+좌·우는 상위 항목을 변경한다. 검색·단일 노출 상태 필터·별도 정렬 중에는 이동을 제한한다.
- 직원 `/hospital-chatbot/qnas/tree`는 상위 선택용 전체 목록을 반환한다. 자기 자신·자손·3단계 항목은 상위 후보에서 제외하고 서버에서도 검증한다.
- 선택 문구는 필수, 답변은 선택이다. SDK는 선택 문구를 내 말풍선, 답변을 안내 말풍선으로 누적하고 해당 항목의 직계 하위만 선택지로 표시한다.
- 최대 3단계이며 상위 미노출 시 하위도 병의원 API에서 제외한다. 상위 삭제는 하위 이동·삭제 후 가능하다.
- Q&A 탐색 대화는 위젯 세션 안에서 유지한다. 상담 요청에는 마지막 선택 ID를 전달하며 서버에는 요청 시점의 마지막 질문·답변 사본을 저장한다.
- 기존 폴더 데이터는 서버에서 Q&A 상위 항목으로 전환한다. 새 화면은 폴더 API를 사용하지 않는다.
