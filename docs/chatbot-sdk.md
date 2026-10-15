# 병의원 챗봇 SDK

## 책임과 연결

`@beaulab/hospital-chatbot-sdk`는 브라우저 Shadow DOM 위젯입니다. API 주소·인증 토큰을 내부에 보관하지 않고 호스트가 제공하는 어댑터를 호출합니다. 병의원 웹의 [HospitalChatbotSdkMount](../apps/hospital-web/components/hospital-chatbot/HospitalChatbotSdkMount.tsx)가 실제 연결 예입니다.

[업무 상태·권한·운영시간](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/business/chatbot.md)은 서버 기준을 따릅니다. SDK 문서는 렌더와 통신 어댑터 계약만 설명합니다.

## 수명

```ts
import { createHospitalChatbot } from "@beaulab/hospital-chatbot-sdk";

const chatbot = createHospitalChatbot({
  loadQnas: async ({ signal }) => hostLoadQnas(signal),
});

chatbot.mount();
// chatbot.open();
// chatbot.close();
// chatbot.destroy();
```

위 예시의 hostLoadQnas는 호스트에서 구현하는 함수입니다. 실제 어댑터는 같은 주체의 API wrapper를 사용합니다. destroy 시 이벤트·타이머·구독을 정리하고, 인증 계정이 바뀌면 이전 계정 데이터를 재사용하지 않습니다.

## Q&A

loadQnas는 ID·parent_id·depth·question·answer·sort_order 등을 반환합니다. 최상위에서 시작해 선택 문구를 회원 말풍선, 답변을 안내 말풍선으로 표시하고 직계 하위 선택지를 제공합니다.

탐색 대화는 메모리 상태입니다. 상담 요청에는 마지막 질문 ID를 보내고 서버가 그 시점 질문·답변 사본을 저장합니다. 클라이언트가 공개 여부를 우회해 숨김 질문을 노출하지 않도록 서버 응답부터 제한합니다.

## 상담·메시지 어댑터

| 어댑터                 | 책임                                 |
| ---------------------- | ------------------------------------ |
| loadAvailability       | 현재 운영 가능 상태·일정·안내        |
| loadActiveConsultation | 병의원의 현재 활성 상담              |
| 상담 요청·취소·종료    | 서버 상태 전환 호출과 최신 결과 전달 |
| loadMessages           | 최신·이후·이전 메시지 구간           |
| 메시지 전송            | 원래 clientMessageId를 서버에 전달   |
| subscribeConsultation  | 변경 시 무효화 신호와 재조회         |
| 이용 이벤트 어댑터     | 위젯·질문 이용 이벤트 기록           |

정확한 이름·인수·옵션은 [공개 타입](../packages/hospital-chatbot-sdk/src/types.ts)이 기준입니다.

loadMessages는 `{ items, lastSequence, hasOlder }`를 반환합니다. afterSequence는 이후, beforeSequence는 이전, 커서 없음은 최신 구간입니다. 서버의 meta.has_older를 전달해야 이전 대화 버튼이 나타납니다.

이후 조회가 현재 계약인 200개를 채우면 마지막 연속 순번부터 다음 구간을 이어 조회합니다. 최신·이전 구간은 같은 자동 연속 조회를 하지 않습니다. 어댑터에서 페이지 크기를 임의 축소하면 누락 복구 조건이 깨질 수 있습니다.

실시간 새 메시지와 지연된 HTTP 응답의 도착 순서가 달라도 연속 순번 확인 전 커서를 건너뛰지 않습니다. 재전송은 원래 clientMessageId와 본문을 유지합니다.

## 실시간과 운영시간

구독 이벤트는 onInvalidated로 API 재조회를 요청하는 방식을 우선합니다. 과거 본문 payload 콜백은 호환 경로입니다. 새 메시지 본문을 인증·권한 재검증 없이 영구 신뢰하지 않습니다.

소켓이 사용할 수 없는 동안 보조 조회로 복구합니다. 큐·Reverb·채널 인증은 호스트와 서버의 책임입니다. SDK 단독 연결 표시가 방송 작업자 정상 상태까지 뜻하지 않습니다.

운영시간 시트는 기존 결과를 표시하며 재조회하고 진행 중 요청을 공유합니다. 일정은 월요일 1~일요일 7, 시·분 문자열과 점심시간을 사용합니다. 휴일은 서울 기준 오늘부터 13일 뒤까지 총 14일 범위이며 내부 휴무 사유는 공개하지 않습니다. 일정 누락과 정상적인 빈 휴일 목록을 구분합니다.

## 스타일·검증

theme의 primary·accent·surface·canvas·text·muted·line·fontFamily로 호스트 토큰을 전달할 수 있습니다. 기본은 뷰랩 브랜드이며 호스트 CSS와 격리합니다.

`pnpm --filter @beaulab/hospital-chatbot-sdk build`로 dist의 ESM·타입을 생성합니다. 다른 패키지의 소스 직접 export 방식과 혼동하지 않습니다.

검증: 최초 탐색, 요청 중복, 대기 취소, 상담 수락, 양방향 전송, 한글 Enter, 재전송, 200개 초과 누락 복구, 이전 기록, 종료 기록, 소켓 단절·복귀, 로그아웃·계정 전환, 모바일 폭을 확인합니다.
