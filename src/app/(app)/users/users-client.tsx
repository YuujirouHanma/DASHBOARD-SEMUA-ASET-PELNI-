"use client";
import { useActionState, useState, useTransition } from "react";
import {
  createUserAction, resetPasswordAction, toggleActiveAction, type UserState,
} from "@/lib/actions/user-actions";
import { PasswordInput } from "../password-input";

export type UserRow = {
  id: number;
  username: string;
  role: string;
  isActive: boolean;
};

const inp = "rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function UsersManager({ users, currentUid }: { users: UserRow[]; currentUid: number }) {
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="mb-3 font-medium">Daftar user</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-3 py-2 font-medium">Username</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border/60">
                  <td className="px-3 py-2">{u.username}</td>
                  <td className="px-3 py-2">{u.role}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      u.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                    }`}>
                      {u.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <ToggleActive user={u} disabled={u.id === currentUid} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <AddUserForm />
        <ResetPasswordForm users={users} />
      </div>
    </div>
  );
}

function AddUserForm() {
  const [state, action, pending] = useActionState<UserState, FormData>(createUserAction, {});
  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="mb-3 font-medium">Tambah user</h2>
      <form action={action} className="flex flex-col gap-3 text-sm">
        <input
          name="username"
          placeholder="Username (huruf saja)"
          required
          pattern="[A-Za-z]+"
          title="Username hanya boleh huruf (tanpa angka atau simbol)."
          onInvalid={(e) =>
            e.currentTarget.setCustomValidity(
              "Username hanya boleh huruf (tanpa angka atau simbol).",
            )
          }
          onInput={(e) => e.currentTarget.setCustomValidity("")}
          className={inp}
        />
        <PasswordInput name="password" placeholder="Password" hint />
        <select name="role" defaultValue="viewer" className={inp}>
          <option value="viewer">viewer</option>
          <option value="admin">admin</option>
        </select>
        {state.pesan && (
          <p className={state.ok ? "text-green-700" : "text-red-700"}>{state.pesan}</p>
        )}
        <button type="submit" disabled={pending}
          className="rounded-lg bg-brand px-4 py-2 font-medium text-brand-fg hover:opacity-90 disabled:opacity-60">
          {pending ? "Menyimpan…" : "Tambah user"}
        </button>
      </form>
    </section>
  );
}

function ResetPasswordForm({ users }: { users: UserRow[] }) {
  const [state, action, pending] = useActionState<UserState, FormData>(resetPasswordAction, {});
  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="mb-3 font-medium">Reset password</h2>
      <form action={action} className="flex flex-col gap-3 text-sm">
        <select name="userId" className={inp}>
          {users.map((u) => <option key={u.id} value={u.id}>{u.username}</option>)}
        </select>
        <PasswordInput name="password" placeholder="Password baru" hint />
        {state.pesan && (
          <p className={state.ok ? "text-green-700" : "text-red-700"}>{state.pesan}</p>
        )}
        <button type="submit" disabled={pending}
          className="rounded-lg border border-border px-4 py-2 font-medium hover:bg-background disabled:opacity-60">
          {pending ? "Memproses…" : "Reset password"}
        </button>
      </form>
    </section>
  );
}

function ToggleActive({ user, disabled }: { user: UserRow; disabled: boolean }) {
  const [pending, start] = useTransition();
  const [pesan, setPesan] = useState("");
  if (disabled) return <span className="text-xs text-muted">akun sendiri</span>;
  return (
    <span>
      <button type="button" disabled={pending}
        onClick={() => start(async () => {
          const res = await toggleActiveAction(user.id, !user.isActive);
          if (!res.ok) setPesan(res.pesan ?? "");
        })}
        className="rounded-lg border border-border px-3 py-1 text-xs hover:bg-background disabled:opacity-60">
        {pending ? "…" : user.isActive ? "Nonaktifkan" : "Aktifkan"}
      </button>
      {pesan && <span className="ml-2 text-xs text-red-600">{pesan}</span>}
    </span>
  );
}
