# @beaulab/hospital-chatbot-sdk

병의원 관리자 Host Application에 삽입하는 뷰랩 챗봇 SDK입니다. SDK는 인증 토큰을 저장하지 않고 Host가 제공하는 `loadQnas` Adapter를 사용합니다.

```ts
import { createHospitalChatbot } from "@beaulab/hospital-chatbot-sdk";

const chatbot = createHospitalChatbot({
  loadQnas: async ({ signal }) => {
    const response = await fetch("/api/v1/hospital/hospital-chatbot/qnas", {
      credentials: "include",
      signal,
    });
    const payload = await response.json();
    return payload.data;
  },
});

chatbot.mount();
// chatbot.open();
// chatbot.close();
// chatbot.destroy();
```

## Q&A 단계

`loadQnas`는 `id, parent_id, depth, question, answer, sort_order`를 반환합니다.
`parent_id: null`인 항목부터 시작하며, 선택 문구와 답변을 말풍선으로 남기고 직계 하위 선택지를 표시합니다.
답변은 빈 문자열이어도 되며 최대 3단계를 지원합니다. 공개되지 않은 상위의 하위 항목은 서버가 제외해야 합니다.
탐색 대화는 메모리에 유지하며 새로고침하면 초기화됩니다. 상담 요청에는 마지막 선택 항목을 전달합니다.

## 상담 연동

- `subscribeConsultation` 어댑터는 식별자만 전달되는 변경 이벤트를 받으면 `onInvalidated()`를 호출합니다. SDK는 상담과 메시지를 API로 다시 조회합니다. 본문을 직접 방송하지 않아 구독 이후 권한이 회수돼도 새 본문이 전달되지 않습니다. 기존 본문 payload의 `onMessage/onConsultationChanged`도 호환합니다. 백엔드 발행 형식을 변경하기 전에 이 어댑터와 SDK를 먼저 배포해야 합니다.

- `loadMessages`는 `afterSequence` 뒤의 새 메시지 또는 `beforeSequence` 앞의 이전 메시지를 조회합니다. 커서가 없으면 최신 구간입니다.
- 조회 크기는 현재 API 계약인 200개입니다. `afterSequence` 조회가 200개를 반환하면 마지막 순번부터 다음 페이지를 이어서 조회합니다. 어댑터는 서버 기본 조회 크기를 줄이지 않아야 합니다. 최초 최신 구간 조회와 이전 대화 조회는 자동 연속 조회하지 않습니다.
- 반환값은 `{ items, lastSequence, hasOlder }`입니다. 서버의 `meta.has_older`를 `hasOlder`로 전달해야 이전 대화 버튼이 표시됩니다.
- 실패한 메시지의 다시 보내기는 원래 `clientMessageId`와 본문을 유지합니다. 호스트는 이 ID를 서버의 `client_message_id`로 그대로 전달해야 합니다.
- 선택 설정 `theme`의 `primary`, `accent`, `surface`, `canvas`, `text`, `muted`, `line`, `fontFamily`로 디자인 토큰을 지정할 수 있습니다. 기본값은 뷰랩 브랜드이며 호스트 페이지 CSS에는 영향을 주지 않습니다.
- 직원·병의원 웹보다 백엔드의 `before_sequence` 지원을 먼저 배포합니다. 기존 어댑터는 동작하지만 `hasOlder`를 제공하지 않으면 이전 대화 버튼이 표시되지 않습니다.

## 운영시간 보기

`loadAvailability`를 연결하면 헤더에 운영시간 보기 버튼이 표시됩니다. 시트를 열 때 기존 조회 결과를 즉시 표시하고 최신 운영 설정을 다시 조회하며, 진행 중인 조회는 공유합니다. 시트 높이는 로딩과 내용 전환 시에도 유지합니다.

- 응답의 `operating_schedule.periods`는 점심시간을 제외한 시간대별 요일(`days`: 월요일 1 ~ 일요일 7), `opens_at`, `closes_at`입니다.
- `break_starts_at`, `break_ends_at`은 공통 점심시간입니다.
- `holidays`는 Asia/Seoul 기준 오늘부터 13일 뒤까지 총 14개 날짜에 해당하는 정기 휴무·선택 공휴일·지정 휴무의 중복 없는 날짜 목록입니다. 범위는 `from`, `to`로 제공합니다.
- 지정 휴무 기간은 범위에 포함되는 날짜를 모두 표시합니다. 운영자 내부 휴무 사유는 공개하지 않습니다.
- `operating_schedule` 누락 또는 null은 조회 불가로 처리합니다. 휴일이 없는 정상 응답(`holidays: []`)과 구분합니다.
- 강제 중단은 기간이 정해진 휴일이 아니므로 별도 안내합니다. 백엔드의 추가 응답 필드를 먼저 배포해야 합니다.

## 빌드 방법

```sh
pnpm --filter @beaulab/hospital-chatbot-sdk build
```

`dist/` 아래에 ESM JavaScript와 TypeScript 선언 파일이 생성됩니다. 스타일은 Shadow DOM에 격리되며, API·실시간 주소를 SDK 내부에 하드코딩하지 않습니다.
