"use client";

import { useState } from "react";

// 누르면 "처리 중…"으로 바뀌고 두 번 눌리지 않게 막는 버튼
export function SubmitButton({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        const form = e.currentTarget.form;
        if (form && form.checkValidity()) {
          // 전송이 시작된 뒤에 버튼을 잠금
          setTimeout(() => setPending(true), 0);
        }
      }}
      className="h-14 rounded-sm bg-accent text-base font-bold text-bg transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? "처리 중…" : children}
    </button>
  );
}
