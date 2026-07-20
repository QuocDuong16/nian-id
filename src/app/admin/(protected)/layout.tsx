import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth, signOut } from "@/auth";
import { AdminShell } from "@/features/admin/admin-shell";
import { adminGithubIds } from "@/server/env";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    redirect("/admin/login");
  }

  async function signOutAdmin() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <AdminShell
      userLabel={session.user.email ?? session.user.name ?? "GitHub admin"}
      signOutAction={signOutAdmin}
    >
      {children}
    </AdminShell>
  );
}
