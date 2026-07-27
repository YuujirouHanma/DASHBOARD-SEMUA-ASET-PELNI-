"use client";
import { useActionState } from "react";
import { loginAction, type LoginState } from "@/lib/actions/auth-actions";
import { inp, btnUtama } from "@/lib/ui";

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
          className={inp}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inp}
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
        className={`mt-1 ${btnUtama}`}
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
