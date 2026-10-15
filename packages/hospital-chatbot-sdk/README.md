# @beaulab/hospital-chatbot-sdk

병의원 웹에 삽입하는 Shadow DOM 위젯입니다. 호스트가 API·인증·실시간 어댑터를 제공하고 SDK는 탐색·상담 UI와 메시지 수명을 관리합니다.

- [SDK 연결·메시지·운영시간 계약](../../docs/chatbot-sdk.md)
- [공개 타입](src/types.ts)
- [병의원 웹 연결 예](../../apps/hospital-web/components/hospital-chatbot/HospitalChatbotSdkMount.tsx)
- [서버 업무 기준](https://github.com/beaulab/beaulab_new_dev/blob/master/docs/business/chatbot.md)

루트에서 `pnpm --filter @beaulab/hospital-chatbot-sdk build`를 실행하면 dist에 ESM과 타입이 생성됩니다. 인증 토큰·서버 주소·secret을 SDK 내부에 넣지 않습니다.
