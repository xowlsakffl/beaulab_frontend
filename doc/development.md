# 화면 개발 규칙

폴더 역할은 [구조 안내](architecture.md), HTTP·권한은 [API와 인증](api.md)을 따릅니다. 아래는 직원 관리자 화면 기준이며, 병의원 웹에서는 공통 UI와 입력·조회 원칙만 재사용합니다.

## 목록을 만들거나 수정할 때

1. `lib/{domain}/list.ts`에 query 파싱·생성, 응답 → 행 변환을 둡니다.
2. Client가 적용된 검색어와 입력 중인 draft를 구분합니다. 검색어는 검색 버튼 또는 Enter로 반영하고, 타이핑마다 목록을 조회하지 않습니다. 선택 즉시 적용하는 필터는 미제출 검색어를 함께 반영하지 않으며 페이지를 1로 되돌립니다. 적용 시점은 각 목록의 업무 정책을 따릅니다.
3. [useListData](../apps/staff-web/hooks/common/useListData.ts)로 로딩·오류·요청 취소·캐시 수명을 관리합니다. 도메인의 `cacheNamespace`를 지정하고 전달받은 `signal`을 API에 넘깁니다.
4. 필터·테이블은 props와 콜백으로 연결합니다. 그 안에서 API·라우터·응답 파싱을 다시 구현하지 않습니다.
5. 페이지·검색·필터·정렬·탭을 URL에 보존합니다. 표시 개수가 고정인 목록은 도메인 정책을 우선합니다.

같은 화면의 query 변경은 [useSyncCurrentPageQuery](../apps/staff-web/hooks/common/useSyncCurrentPageQuery.ts)를 사용합니다. 조건을 기록하는 동작과 뒤로가기·외부 URL에서 조건을 복원하는 동작을 구분합니다. 실제 다른 페이지로 이동할 때는 Next Link/router를 사용합니다.

상세·수정으로 들어갈 때 `returnTo`를 유지하고, 저장 후 목록으로 돌아갈 때 `highlight`로 변경 행을 강조합니다. 취소에는 highlight를 만들지 않습니다. 날짜 필터는 [date-range-filter.ts](../apps/staff-web/lib/common/date-range-filter.ts)를 재사용하며 연도는 네 자리로 표시합니다. 이 표시 형식은 API 날짜 값과 필터 적용 시점을 바꾸지 않습니다.

조회 시 주의할 점:

- 독립적인 summary·목록·옵션 조회는 함께 시작합니다. 이미지 preload가 테이블 표시를 막지 않게 합니다.
- 같은 목록을 새로 조회하는 동안 기존 행을 불필요하게 비우지 않습니다. 단, 컬럼이나 대상이 달라지는 탭 전환에는 이전 데이터가 새 헤더 아래 나타나지 않게 처리합니다.
- 늦게 도착한 응답은 현재 조건의 목록·로딩 상태를 덮어쓰면 안 됩니다. 취소와 오류를 구분합니다.
- 옵션 검색은 `useDebouncedRemoteOptions`와 등록된 캐시를 사용합니다. 수정 화면의 기존 선택값은 검색 전에도 보여야 합니다.
- 테이블 페이지네이션은 `DataTable`의 `meta`/`onGoPage`, 정렬은 `DataTableSortHeader`를 사용합니다. 같은 footer를 다시 만들지 않습니다.

## 등록·수정 폼

기본 흐름은 `검증 → payload 생성 → API → 성공/오류 처리`입니다.

- 등록·수정이 같은 섹션 컴포넌트를 사용합니다. 등록 페이지 파일을 수정 페이지에서 직접 import하지 않습니다.
- 값은 `form` 객체로, 파일·기존 미디어·모달·로딩은 필요한 별도 상태로 관리합니다.
- 초기값·입력 검증·서버 응답 변환·FormData 생성은 도메인 `form.ts`에 둡니다. API·DOM·라우터를 검증 함수에서 호출하지 않습니다.
- 입력 오류는 필드 아래에 표시하고 첫 오류 필드로 포커스를 보냅니다. 서버 오류 키가 다르면 도메인에서 매핑합니다.
- 파일 규격·필수값 문구는 도메인 검증이 소유합니다. 공통 입력 UI가 도메인 규칙을 판단하지 않습니다.
- 저장 중 버튼을 막고, 성공한 경우에만 완료 안내·이동을 합니다. 금전 요청은 버튼 비활성화 외에 [멱등 키](api.md#중복-실행-방지)가 필요합니다.
- 사업자번호처럼 표시 형식과 저장값이 다른 입력은 payload에서 정규화합니다. `maxLength`만으로 유효성 검증을 대신하지 않습니다.

## 먼저 찾을 공통 UI

| 용도                        | 재사용할 것                                                                      |
| --------------------------- | -------------------------------------------------------------------------------- |
| 한 줄 입력·선택·체크        | ui-admin `InputField`, `Select`, `FormCheckbox`                                  |
| 날짜·탭                     | ui-admin 날짜 필터, `SegmentedTabs`                                              |
| 목록·정렬·페이지 이동       | ui-admin `DataTable`, `DataTableSortHeader`, `Pagination`                        |
| 모달·도움말                 | ui-admin Modal 계열, `HelpPopover`                                               |
| 파일·이미지·본문 편집       | ui-admin `InlineFileSelect`, `MediaUploader`, `RichTextEditor`                   |
| 단일 이미지 업로드·미리보기 | staff `ImageUploadPreviewCard`                                                   |
| 목록 summary                | staff `SummaryCountCard`, `SummaryCardsGrid`                                     |
| 상세 필드·카드              | staff의 기존 병의원 상세 섹션과 공통 detail UI                                   |
| 조회 실패                   | 테이블 error row / staff `LoadErrorState`                                        |
| 히스토리                    | staff `OperationHistoryCard`, `OperationHistoryDisplay`, `useOperationHistories` |

관리자 한 줄 입력·선택창은 목록 검색창과 같은 **높이 32px(`h-8`)·글자 13px·좌우 여백 10px**을 기본으로 사용합니다. `InputField`, `Select`, 날짜·다중선택 필터와 검색용 `Button size="filter"`에 적용합니다. 개별 화면에서 높이·글자 크기를 덮어쓰지 않고, 아이콘에 필요한 좌우 여백과 너비만 조정합니다. textarea는 같은 글자 크기를 사용하되 여러 줄 높이를 유지합니다. 이미지 영역·편집기·선택 목록·일반 액션 버튼은 별도입니다. 로그인·비밀번호 찾기·재설정 및 공개 계정 생성 화면은 `InputField density="comfortable"`로 기존 44px 크기를 유지합니다.

`InputField`의 `onChange`는 이벤트를, `Select`와 textarea wrapper의 `onChange`는 값을 전달합니다. 기본 HTML 속성·ref·focus·접근성 속성도 전달할 수 있습니다. 이 계약을 임의로 바꾸지 않습니다.

좁은 다중선택 필터는 `CheckboxFilterDropdown`의 `selectionDisplay="count"`로 선택 개수를 표시할 수 있습니다. 이 경우 실제 선택 이름은 툴팁으로 제공하며, 기본값은 기존 이름 나열 방식입니다. 필터의 기본 `density="compact"`는 드롭다운 내부 항목도 줄이며, 공통 `Checkbox`의 `size="sm"`을 사용합니다. 일반 체크박스 크기는 유지합니다.

공통 `DateRangeFilterDropdown`은 작은 달력과 오른쪽 하단 초기화·닫기 아이콘을 사용합니다. 선택 전후 날짜 글자 크기는 동일하며 선택 범위의 배경과 굵기로 구분합니다. 선택 날짜 스타일은 DayPicker의 `modifiersStyles`로 지정합니다. 각 아이콘에 접근 가능한 이름과 툴팁을 제공합니다. `onConfirm`은 호출 화면의 기존 콜백을 유지하며, 날짜 확정이 필요한 등록·수정폼과 대시보드는 `confirmLabel="선택 완료"`로 체크 아이콘을 표시합니다. 닫기 아이콘으로 날짜 저장 동작을 숨기지 않습니다.

성공·실패 안내는 기존 전역 alert를 사용하고 `window.alert()`를 추가하지 않습니다. 데이터 조회 오류와 빈 목록을 구분하고, 임의의 재시도 카드나 페이지별 로딩 디자인을 만들지 않습니다.

아이콘·간격·hover·텍스트 크기는 공통 컴포넌트와 가까운 기존 화면을 기준으로 맞춥니다. 각 페이지의 CSS 값을 문서에 복사해 별도 기준으로 관리하지 않습니다. 드롭다운·모달이 화면 아래에서 잘리지 않는지 확인합니다.

직원 관리자 본문은 연한 회색 배경을 사용하며, 헤더와 콘텐츠는 흰색으로 구분합니다. 페이지 바깥 여백은 관리자 레이아웃에서 관리합니다. 써머리·필터·목록을 하나의 영역으로 구성할 때는 내부에 카드 외곽선을 중복하지 않고 `DataTable`의 `variant="embedded"`를 사용합니다. 정렬 헤더의 `indicator="triangles"`는 위·아래 표시를 함께 유지하며 활성 방향만 강조합니다. 정렬 상태는 컬럼의 `ariaSort`에도 전달합니다. 이 옵션을 지정하지 않은 기존 목록의 구성은 유지합니다.

상태 뱃지는 `Badge`·`StatusValueBadge`의 공통 팔레트를 사용합니다. `light`는 낮은 채도의 배경·진한 글자·1px 내부 테두리, `solid`는 같은 계열의 진한 배경·흰색 글자를 사용합니다. 상태와 색상의 대응은 도메인에서 유지하며 개별 목록에서 같은 상태의 색상을 임의로 덮어쓰지 않습니다.

## 뱃지와 Summary

상태는 ui-admin `StatusValueBadge`에 라벨과 색상을 전달합니다. 컬럼마다 새 뱃지 컴포넌트를 만들지 않습니다.

- [status-badge-colors.ts](../apps/staff-web/lib/common/status-badge-colors.ts): 상태 의미 → 공통 색상
- [review-status.ts](../apps/staff-web/lib/common/review-status.ts): 검수 코드 → 문구·색상
- [status-labels.ts](../apps/staff-web/lib/common/status-labels.ts): 운영·공개 상태
- [content-report.ts](../apps/staff-web/lib/common/content-report.ts): 신고 상태

검수는 미신청=회색, 신청=파랑, 검수=주황, 승인=초록, 반려=빨강입니다. 신고접수는 연한 노랑, 운영중지·제한 상태는 해당 공통 주황을 사용합니다. 색상값을 도메인 CSS에 재정의하지 않습니다.

Summary도 같은 의미의 상태 색상을 사용합니다. 진행 중 이벤트처럼 특정 상태 뱃지와 대응하지 않는 지표는 기존 브랜드색을 유지합니다. 조회 전 수치를 실제 0처럼 표시하지 않으며, `-`와 단위 표시는 기존 summary formatter를 따릅니다. 충전금 현황의 연결형 지표 영역은 일반 목록 summary와 다른 레이아웃을 유지합니다.

공개여부·운영중지·검수상태·계정 로그인 가능 여부는 서로 다른 값입니다. 한 status나 하나의 색상 분기로 합치지 않습니다.

## 파일과 미리보기

- 병의원 로고·의료진 프로필·이벤트 썸네일/페이지·프로모션 배너·동영상 썸네일은 staff 공통 `ImageUploadPreviewCard`를 사용합니다. 빈 영역 클릭으로 등록하고, 파일선택 버튼은 이미지 영역 안쪽 우측 하단에 통일합니다. 파일 선택·교체·드롭·빈 상태·호버는 공통에서 처리하고, 비율과 제목 노출만 옵션으로 지정합니다. 도메인 컴포넌트에는 URL 해석·파일 검증·저장 콜백 연결을 유지합니다.
- URL은 [media.ts](../apps/staff-web/lib/common/media.ts)의 `resolveMediaAssetUrl`로 해석합니다. 화면에서 `/storage`를 조합하지 않습니다.
- 확장자·MIME·용량은 공통 검증 함수와 도메인 조건으로 확인합니다. 단순 표시 비율을 업로드 차단 조건으로 바꾸지 않습니다.
- object URL은 `@beaulab/ui-admin/hooks`의 `useObjectUrl`로 생성·해제합니다. render 중 생성하거나 미리보기마다 새 URL을 만들지 않습니다.
- 기존 파일을 유지하는 수정에서 새 파일을 요구하지 않습니다. 기존 ID·새 파일·삭제·순서를 구분해 최종 상태를 보냅니다.
- 단일 파일의 `existing_*_id`, 다중 파일의 `existing_*_ids[]` 등 실제 필드명은 해당 API 계약을 따릅니다.
- 병의원 갤러리는 `gallery_order[]`에 `existing:{id}` / `new:{index}`를 사용합니다. 혼합 정렬 후 신규 파일 인덱스도 맞아야 합니다.
- 다운로드는 staff `downloadFile`을 사용합니다. 외부 파일에 인증 헤더를 전달하지 않습니다.
- 목록은 썸네일·지연 로딩을 우선 사용하고, 이미지가 없거나 로딩 중이어도 크기를 유지합니다.

## 히스토리와 메모

히스토리는 서버의 `changes`와 `field_label`, `before_display`, `after_display`를 우선 렌더링합니다. JSON 원본이나 원시 상태 코드를 UI에서 임의 번역하지 않습니다. 단일 `field`/`before_value`/`after_value`는 이전 응답 호환용입니다.

`useOperationHistories`에 도메인 endpoint를 전달합니다. 페이지 이동 중 기존 행을 유지하되, 다른 대상의 히스토리를 표시하지 않습니다. 상태 변경 후 첫 페이지를 다시 조회하고 오류를 빈 목록으로 숨기지 않습니다.

관리자 메모는 공통 다형 연결 기능입니다. 쓰기 버튼은 메모 쓰기 권한을 기준으로 제어하고, 붙어 있는 도메인의 수정 권한까지 중복 요구하지 않습니다. 대상 접근 검증은 서버 책임입니다.

## 성능을 볼 때

API 응답, mapper 계산, 이미지 로드, React 렌더, 레이아웃 변화를 나눠 확인합니다. 개발 서버 최초 컴파일 시간이나 한 번의 시드 데이터 측정으로 운영 성능을 판단하지 않습니다.

불필요한 순차 조회·중복 옵션 조회·이미지 대기를 먼저 제거합니다. 큰 모달은 `next/dynamic`과 조건부 렌더를 검토하되 모든 작은 컴포넌트를 분할하거나 무조건 memoize하지 않습니다. SSR과 첫 브라우저 렌더의 DOM도 일치해야 합니다.

## 검증

변경 파일만 포맷합니다. `<변경 파일>`과 앱 이름은 실제 작업 대상으로 바꿉니다.

```bash
pnpm exec prettier --write <변경 파일>
pnpm --filter staff-web lint
pnpm --filter staff-web typecheck
```

공통 패키지·여러 앱 변경 또는 배포 전에는 전체를 확인합니다.

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm format:check
```

프론트는 테스트 코드와 테스트 러너를 사용하지 않습니다. 린트·타입 검사·빌드와 브라우저 수동 확인으로 검증하며, 자동 회귀 검증이 없다는 점과 확인하지 못한 흐름을 PR에 명시합니다.

문서만 바꾼 경우에는 `pnpm exec prettier --check README.md AGENTS.md doc`와 내부 링크 확인이면 됩니다.

브라우저에서는 초기 로딩·오류·빈 결과, 검색 후 뒤로가기, 수정값 복원, 연속 입력·선택, 파일 교체, 권한 없는 계정, 좁은 화면에서의 넘침을 확인합니다. 병의원 웹은 모바일 폭도 확인합니다. 실제 환불·발송·계정 변경으로 검증하지 말고 승인된 개발 데이터와 격리된 환경을 사용합니다.
