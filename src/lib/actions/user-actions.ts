"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, createUser, setPassword, setActive } from "@/lib/auth";
import type { Role } from "@/lib/constants";

export type UserState = { ok?: boolean; pesan?: string };

export async function createUserAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const actor = await requireAdmin();
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");
  const role: Role = formData.get("role") === "admin" ? "admin" : "viewer";
  const res = await createUser(username, password, role, actor.uid);
  if (res.ok) revalidatePath("/users");
  return res;
}

export async function resetPasswordAction(
  _prev: UserState,
  formData: FormData,
): Promise<UserState> {
  const actor = await requireAdmin();
  const userId = Number(formData.get("userId"));
  const password = String(formData.get("password") ?? "");
  return setPassword(userId, password, actor.uid);
}

export async function toggleActiveAction(
  userId: number,
  active: boolean,
): Promise<UserState> {
  const actor = await requireAdmin();
  if (userId === actor.uid) {
    return { ok: false, pesan: "Tidak bisa menonaktifkan akun sendiri." };
  }
  const res = await setActive(userId, active, actor.uid);
  if (res.ok) revalidatePath("/users");
  return res;
}
