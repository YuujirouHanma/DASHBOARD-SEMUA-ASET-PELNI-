import { listUsers } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { UsersManager, type UserRow } from "./users-client";

export default async function UsersPage() {
  const sesi = await getSession();
  const users = await listUsers();
  const rows: UserRow[] = users.map((u) => ({
    id: u.id, username: u.username, role: u.role, isActive: u.isActive,
  }));

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 text-2xl font-semibold">👥 Manajemen User</h1>
      <UsersManager users={rows} currentUid={sesi?.uid ?? -1} />
    </div>
  );
}
