"use client";

import { Button } from "@beaulab/ui-admin";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section
      role="alert"
      className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-lg border border-gray-200 bg-white p-6"
    >
      <p className="text-sm text-gray-600">화면을 불러오지 못했습니다. 다시 시도해 주세요.</p>
      <Button type="button" size="sm" variant="outline" onClick={reset}>
        다시 시도
      </Button>
    </section>
  );
}
