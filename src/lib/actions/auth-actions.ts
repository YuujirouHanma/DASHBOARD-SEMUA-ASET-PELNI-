"use server";
import { redirect } from "next/navigation";
import { authenticate, requireUser, changeOwnPassword } from "@/lib/auth";
import { createSession, destroySession } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import {
  getClientIp,
  loginLockRemaining,
  registerLoginFail,
  clearLoginFails,
} from "@/lib/rate-limit";

export type LoginState = { error?: string };

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Username dan password wajib diisi." };

  const ip = await getClientIp();
  const uname = username.toLowerCase();

  const sisaKunci = await loginLockRemaining(ip, uname);
  if (sisaKunci > 0) {
    const menit = Math.ceil(sisaKunci / 60);
    return { error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${menit} menit.` };
  }

  const user = await authenticate(username, password);
  if (!user) {
    await registerLoginFail(ip, uname);
    await logAudit({
      userId: null, aksi: "login_gagal", tabel: "users",
      detail: `${username} @ ${ip}`,
    });
    return { error: "Username atau password salah." };
  }

  await clearLoginFails(ip, uname);
  await createSession(user);
  await logAudit({
    userId: user.uid, aksi: "login", tabel: "users",
    recordId: user.uid, detail: user.username,
  });
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

export type PwState = { ok?: boolean; pesan?: string };

export async function changePasswordAction(
  _prev: PwState,
  formData: FormData,
): Promise<PwState> {
  const user = await requireUser();
  const lama = String(formData.get("lama") ?? "");
  const baru = String(formData.get("baru") ?? "");
  const konfirmasi = String(formData.get("konfirmasi") ?? "");
  if (baru !== konfirmasi) return { ok: false, pesan: "Konfirmasi password tidak sama." };
  const res = await changeOwnPassword(user.uid, lama, baru);
  return { ok: res.ok, pesan: res.pesan };
}
