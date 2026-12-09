import { MfaVerifyForm } from "./mfa-verify-form";

export default function MfaPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <p className="mb-2 text-sm font-bold text-accent">관리자 · 2단계 인증</p>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight">인증 코드 입력</h1>
        <p className="mb-8 text-sm text-muted">휴대폰 인증 앱(Google Authenticator 등)에 표시된 6자리 숫자를 입력하세요.</p>
        <MfaVerifyForm />
      </div>
    </main>
  );
}
