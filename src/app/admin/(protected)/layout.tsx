import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth, signOut } from "@/auth";
import { adminGithubIds } from "@/server/env";

const navigation = [
  ["Overview", "/admin"],
  ["Profile & About", "/admin/profile"],
  ["Projects", "/admin/projects"],
  ["Skills", "/admin/capabilities"],
  ["Socials", "/admin/socials"],
  ["Music", "/admin/tracks"],
  ["Media", "/admin/media"],
  ["Inbox", "/admin/messages"],
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    redirect("/admin/login");
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <i /> NIAN / CMS
        </Link>
        <nav>
          {navigation.map(([label, href]) => (
            <Link href={href} key={href}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-user">
          <span>{session.user.email ?? session.user.name}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <button>Sign out</button>
          </form>
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
