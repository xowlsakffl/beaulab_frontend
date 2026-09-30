# @beaulab/hospital-chatbot-sdk

병원 관리자 Host Application에 삽입하는 뷰랩 챗봇 SDK입니다. SDK는 인증 토큰을 저장하지 않고 Host가 제공하는 `loadQnas` Adapter를 사용합니다.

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

## 빌드

```sh
pnpm --filter @beaulab/hospital-chatbot-sdk build
```

`dist/` 아래에 ESM JavaScript와 TypeScript 선언 파일이 생성됩니다. 스타일은 Shadow DOM에 격리되며, API·실시간 주소를 SDK 내부에 하드코딩하지 않습니다.
