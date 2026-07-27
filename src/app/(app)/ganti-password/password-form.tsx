"use client";
import { useActionState } from "react";
import { changePasswordAction, type PwState } from "@/lib/actions/auth-actions";
import { PasswordInput } from "../password-input";
import { Pesan } from "../ui";
import { inp, btnUtama } from "@/lib/ui";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PwState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="flex flex-col gap-3 text-sm">
      <input name="lama" type="password" placeholder="Password lama" required className={inp} />
      <PasswordInput name="baru" placeholder="Password baru" hint />
      <PasswordInput name="konfirmasi" placeholder="Ulangi password baru" />
      {state.pesan && <Pesan ok={state.ok}>{state.pesan}</Pesan>}
      <button type="submit" disabled={pending} className={btnUtama}>
        {pending ? "Memproses…" : "Ganti password"}
      </button>
    </form>
  );
}
