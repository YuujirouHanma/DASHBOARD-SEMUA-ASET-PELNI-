"use client";
import { useActionState } from "react";
import { changePasswordAction, type PwState } from "@/lib/actions/auth-actions";
import { PasswordInput } from "../password-input";

const inp = "rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PwState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-3 text-sm">
      <input name="lama" type="password" placeholder="Password lama" required className={inp} />
      <PasswordInput name="baru" placeholder="Password baru" hint />
      <PasswordInput name="konfirmasi" placeholder="Ulangi password baru" />
      {state.pesan && (
        <p className={state.ok ? "text-green-700" : "text-red-700"}>{state.pesan}</p>
      )}
      <button type="submit" disabled={pending}
        className="rounded-lg bg-brand px-4 py-2 font-medium text-brand-fg hover:opacity-90 disabled:opacity-60">
        {pending ? "Memproses…" : "Ganti password"}
      </button>
    </form>
  );
}
