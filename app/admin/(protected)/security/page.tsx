import { MfaSettings } from "./mfa-settings";
import { PasswordForm } from "./password-form";

export default function SecurityPage() {
  return (
    <div className="grid gap-12">
      <div>
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight">보안 설정</h1>
        <p className="text-muted">관리자 계정을 안전하게 지키는 설정입니다.</p>
      </div>

      <section>
        <h2 className="mb-1 border-b border-ink pb-3 text-xl font-extrabold">2단계 인증 (TOTP)</h2>
        <p className="mb-5 mt-3 text-sm text-muted">
          켜 두면 비밀번호가 새어 나가도 휴대폰 인증 앱의 6자리 코드 없이는 로그인할 수 없습니다. 강력히 권장합니다.
        </p>
        <MfaSettings />
      </section>

      <section>
        <h2 className="mb-1 border-b border-ink pb-3 text-xl font-extrabold">비밀번호 변경</h2>
        <p className="mb-5 mt-3 text-sm text-muted">
          12자 이상, 영어 대·소문자와 숫자·기호를 섞어 주세요. 다른 사이트와 같은 비밀번호는 쓰지 마세요.
        </p>
        <PasswordForm />
      </section>
    </div>
  );
}
