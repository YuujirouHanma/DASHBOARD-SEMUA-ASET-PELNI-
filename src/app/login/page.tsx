import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mb-3 text-3xl">🏢</div>
          <h1 className="text-xl font-semibold">Dashboard Aset PELNI</h1>
          <p className="mt-1 text-sm text-muted">Masuk untuk melanjutkan</p>
        </div>
        <LoginForm />
        <p className="mt-6 text-center text-xs text-muted">
          Pusat · Kemayoran · Cabang
        </p>
      </div>
    </main>
  );
}
