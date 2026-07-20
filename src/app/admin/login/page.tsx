import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signIn } from "@/auth";
import { adminGithubIds } from "@/server/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user.githubId && adminGithubIds().has(session.user.githubId)) redirect("/admin");
  const { error } = await searchParams;
  const configured = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);

  return (
    <main className="admin-login">
      <section className="admin-login-card">
        <p className="eyebrow">NIAN / CONTROL ROOM</p>
        <h1>Portfolio CMS</h1>
        <p>Đăng nhập bằng tài khoản GitHub đã được thêm vào allowlist numeric ID.</p>
        {error ? <p className="admin-alert">GitHub account này không có quyền truy cập.</p> : null}
        {!configured ? (
          <p className="admin-alert">OAuth chưa được cấu hình trong môi trường hiện tại.</p>
        ) : null}
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/admin" });
          }}
        >
          <button className="admin-primary" disabled={!configured}>
            Continue with GitHub
          </button>
        </form>
        <Link href="/vi">← Trở về portfolio</Link>
      </section>
    </main>
  );
}
