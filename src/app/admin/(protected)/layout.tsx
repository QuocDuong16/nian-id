import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SESSION_COOKIE, getSession } from "@/auth";
import { AdminShell } from "@/features/admin/admin-shell";
import { adminGithubIds } from "@/server/env";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    redirect("/admin/login");
  }

  async function signOutAdmin() {
    "use server";
    const store = await cookies();
    store.delete(SESSION_COOKIE);
    redirect("/admin/login");
  }

  return (
    <AdminShell userLabel={session.user.name || "GitHub admin"} signOutAction={signOutAdmin}>
      {children}
    </AdminShell>
  );
}
