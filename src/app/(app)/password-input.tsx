"use client";
import { useState } from "react";
import { PASSWORD_MIN } from "@/lib/password";
import { inpPadKanan } from "@/lib/ui";

/**
 * Input password dengan tombol "Lihat/Sembunyikan" (praktik terbaik UX) +
 * minlength bawaan browser. Validasi otoritatif tetap di server.
 */
export function PasswordInput({
  name,
  placeholder = "Password",
  hint = false,
}: {
  name: string;
  placeholder?: string;
  hint?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        <input
          name={name}
          type={show ? "text" : "password"}
          placeholder={placeholder}
          required
          minLength={PASSWORD_MIN}
          autoComplete="new-password"
          className={inpPadKanan}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs text-muted hover:text-foreground"
          aria-label={show ? "Sembunyikan password" : "Lihat password"}
        >
          {show ? "Sembunyikan" : "Lihat"}
        </button>
      </div>
      {hint && (
        <p className="text-xs text-muted">
          Minimal {PASSWORD_MIN} karakter. Disarankan frasa panjang; hindari
          password umum.
        </p>
      )}
    </div>
  );
}
