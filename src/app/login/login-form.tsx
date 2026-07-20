"use client";
import { useActionState } from "react";
import { loginAction, type LoginState } from "@/lib/actions/auth-actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    loginAction,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Username</span>
        <input
          name="username"
          autoComplete="username"
          required
          className="rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 rounded-lg bg-brand px-4 py-2.5 font-medium text-brand-fg transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Memproses…" : "Masuk"}
      </button>

      <details open={!!state.error} className="text-sm text-muted">
        <summary className="cursor-pointer select-none hover:text-foreground">
          Lupa password?
        </summary>
        <p className="mt-1.5 leading-relaxed">
          Hubungi <span className="font-medium text-foreground">admin pusat</span>{" "}
          untuk mereset password Anda. Demi keamanan, reset password hanya bisa
          dilakukan oleh admin.
        </p>
      </details>
    </form>
  );
}
