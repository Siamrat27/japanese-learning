import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { CreateUserForm } from "./create-user-form";
import { UsersTable } from "./users-table";

export default async function AdminUsersPage() {
  const { profile: me } = await requireAdmin();
  const supabase = await createClient();
  const [{ data: users }, { data: enr }] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("enrollments").select("user_id"),
  ]);
  const counts: Record<string, number> = {};
  (enr ?? []).forEach((e) => (counts[e.user_id] = (counts[e.user_id] ?? 0) + 1));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">จัดการผู้ใช้</h1>
      <CreateUserForm />
      <UsersTable users={(users ?? []) as Profile[]} enrollCounts={counts} meId={me.id} />
    </div>
  );
}
