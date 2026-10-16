# API·세션·상태 관리

## 서버 상태와 화면 상태

서버 응답은 목록·상세·옵션 데이터이고, 입력 중인 값·열린 모달·선택 탭은 클라이언트 상태입니다. 적용된 검색 조건과 작성 중인 검색어도 분리합니다. 파생 가능한 값은 별도 상태로 중복 저장하기 전에 동기화 비용을 검토합니다.

## HTTP와 세션

직원 요청은 [앱 wrapper](../apps/staff-web/lib/common/api.ts), 공통 HTTP는 [api-client](../packages/api-client/src/client.ts), 세션 처리는 [session.ts](../packages/api-client/src/session.ts)를 사용합니다.

브라우저는 같은 출처 rewrite로 쿠키·CSRF를 보내고, 프로필·CSRF는 메모리에 보관합니다. 새로고침 때 서버에서 복구하고 동시 복구는 공유합니다. localStorage의 오래된 토큰 값은 인증 근거가 아닙니다.

로그인·로그아웃·세션 교체마다 actor 세대를 바꿉니다. 이전 세대의 프로필·401·CSRF·다운로드·실시간 응답이 새 계정 상태를 지우거나 복구하지 않게 합니다. 로그인·로그아웃 변경 작업도 어댑터 안에서 순서를 관리합니다.

직원 `/auth/login` 입력은 `nickname,password`를 유지합니다. `two_factor_required:true` 응답은 로그인 완료가 아니며 `challenge_id,expires_at,method:totp,recovery_available`을 메모리의 화면 상태로만 보관합니다. `/auth/two-factor`에 `challenge_id,code`를 보내 정상 로그인 응답을 받은 뒤에만 공유 세션 어댑터가 프로필·세션 시각을 설정합니다. 취소·화면 이탈은 대기 중인 로그인 절차를 거절합니다. 비밀번호·challenge·등록 키·복구 코드를 URL·브라우저 저장소·로그에 남기지 않습니다.

`/auth/recovery`는 `challenge_id,recovery_code`로 재등록을 시작할 뿐 세션을 만들지 않습니다. 초대·메일 재등록은 `/staff-invitation#token=...`에서 fragment를 읽은 즉시 주소창에서 제거하고 `/auth/invitation/inspect`와 `/auth/invitation/start`의 POST 본문으로만 전달합니다. 재등록은 현재 비밀번호를 사용하며 비밀번호 재설정이 아닙니다. `/auth/enrollment/complete` 성공도 자동 로그인하지 않습니다.

로그아웃 통신 실패를 성공으로 처리하지 않습니다. 인증 변경 후 이전 계정의 목록·옵션 캐시를 폐기하고 다른 탭에도 알립니다. 브라우저 쿠키를 서버 간 요청에 임의 복사하지 않습니다.

## 오류와 재시도

| 상황                     | 처리                                                 |
| ------------------------ | ---------------------------------------------------- |
| 401                      | 보호 요청의 세션 확인·로그인 이동                    |
| 세션 조회의 네트워크·5xx | 로그인 실패로 단정하지 않고 공통 오류·재확인         |
| 페이지 본문 403          | 권한 갱신 후 `/access-denied`                        |
| 모달·메모·저장 403       | 해당 영역에 오류. 페이지 전체를 강제로 이동하지 않음 |
| CSRF 오류                | 캐시 폐기 후 다음 요청에서 재발급                    |
| 입력 오류                | 필드 또는 해당 액션의 공통 오류 영역                 |
| 요청 취소                | 다른 요청으로 교체된 정상 수명 종료로 구분           |
| 429·변경 응답 유실       | 자동 재전송하지 않음                                 |

GET의 기본 제한은 30초입니다. 변경 요청은 기본 타임아웃·자동 재시도를 적용하지 않습니다. 응답이 없다고 저장·발송이 실패했다고 단정할 수 없기 때문입니다.

`latestKey`는 같은 actor/baseURL의 동일 키 요청을 교체합니다. 무관한 화면이 같은 키를 써서 서로 취소하지 않도록 합니다.

## 목록과 옵션 캐시

[useListData](../apps/staff-web/hooks/common/useListData.ts)는 AbortSignal, 요청 순번, 요청 키, 캐시 세대를 함께 비교합니다. 마지막 조건에 맞는 응답만 화면·캐시에 반영합니다.

목록 기본 TTL은 30초이며 캐시가 있어도 최신 서버 조회를 수행합니다. 옵션 요청은 해당 helper의 TTL·진행 중 요청 공유·크기 제한을 사용합니다. 검색·대상·필터 등 결과에 영향을 주는 값은 키에 포함합니다.

변경 성공 시 [mutation-effects](../apps/staff-web/lib/common/mutation-effects.ts)에서 영향받는 목록·옵션 범위만 무효화합니다. 분류하지 못한 변경은 현재 전체 무효화로 처리됩니다. 메모·임시 업로드·초대 때문에 모든 업무 목록을 임의로 비우지 않습니다.

저장 전 시작한 조회가 저장 후 캐시에 옛값을 다시 넣지 않도록 세대를 검사합니다. 세션·권한 변경 때도 같은 원칙입니다. 컴포넌트별 독립 Map으로 이 흐름을 우회하지 않습니다.

## 필터와 URL

왼쪽 선택·날짜·숫자 필터는 변경 즉시 적용합니다. 오른쪽 검색은 버튼·Enter로만 적용하고 미제출 검색어를 필터 변경에 함께 전송하지 않습니다. 조건 변경 시 페이지를 1로 이동하되 URL 복원 때는 저장된 페이지·조건을 유지합니다.

잘못된 최소·최대 범위는 입력을 유지하고 오류를 표시하며 마지막 유효 조건을 조회합니다. 정렬은 내림차순 → 오름차순 → 서버 기본 순환입니다. 명시적 선택은 서버 기본 정렬과 같아도 URL에 보존합니다.

다중 값은 서버 계약대로 직렬화합니다. 카테고리 상태처럼 CSV를 받는 필드를 같은 query key 반복 방식으로 보내면 PHP에서 값이 손실될 수 있습니다.

## 멱등 요청

지급·회수·환불·발송 등은 [usePersistentIdempotencyKeys](../apps/staff-web/hooks/common/usePersistentIdempotencyKeys.ts)를 사용합니다. 직원·대상·금액·사유를 구분하는 안정적인 signature로 키를 얻고 서버에 그대로 전송합니다.

응답 유실·모달 닫기·네트워크 실패만으로 키를 버리지 않습니다. 성공을 확인했을 때만 confirm합니다. 키 정리 실패가 서버 성공을 실패로 바꾸거나 새 요청을 발생시키면 안 됩니다.

키는 탭 sessionStorage에 보존되고 요청 내용은 지문으로 저장합니다. 저장소를 사용할 수 없으면 새 요청을 중단합니다. 탭 데이터가 사라진 후에는 처리 내역 확인이 필요합니다. 이것은 비밀번호·세션 토큰을 저장한다는 의미가 아닙니다.

## 권한·알림·파일

[route-permissions](../apps/staff-web/lib/common/routing/route-permissions.ts)와 [Guard](../apps/staff-web/components/common/guard.tsx)가 직접 경로도 보호합니다. 매핑이 없으면 허용하지 않습니다. 메뉴 숨김만으로 끝내지 않습니다. 일부 경로는 모든 필수 권한을 함께 요구합니다.

알림은 상세 조회 성공·확인한 메시지를 기준으로 읽고 목록 선조회로 읽지 않습니다. [읽음 매핑](../apps/staff-web/lib/notification/view-read.ts)과 서버 수신함을 사용하며 행 강조를 상태 코드로 재구현하지 않습니다.

파일은 media helper로 URL을 해석하고 downloadFile로 받습니다. 외부 URL에 직원 인증 헤더를 전달하지 않습니다. 파일명은 Content-Disposition과 미디어 메타데이터를 사용합니다.

## 관련 기준

[서버 API·보안](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/technical/api-security.md), [직원 권한](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/business/staff-permissions.md), [알림](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/business/notifications.md).
