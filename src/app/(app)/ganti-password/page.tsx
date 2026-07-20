import { PasswordForm } from "./password-form";

export default function GantiPasswordPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-5 text-2xl font-semibold">🔑 Ganti Password</h1>
      <div className="rounded-xl border border-border bg-surface p-6">
        <PasswordForm />
      </div>
    </div>
  );
}
