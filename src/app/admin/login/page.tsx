import { redirect } from "next/navigation";
import Link from "next/link";
import { auth, signIn } from "@/auth";
import { SubmitButton } from "@/features/admin/action-form";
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
    <main className="admin-login" id="main-content" tabIndex={-1}>
      <section className="admin-login-card">
        <Link className="admin-brand" href="/" aria-label="Nian portfolio">
          <span className="admin-brand-mark" aria-hidden="true" />
          <span>NIAN / CMS</span>
        </Link>
        <h1>Portfolio CMS</h1>
        <p>Sign in with the GitHub account on the numeric ID allowlist.</p>
        {error ? <p className="admin-alert">This GitHub account is not authorized.</p> : null}
        {!configured ? (
          <p className="admin-alert">OAuth is not configured in this environment.</p>
        ) : null}
        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/admin" });
          }}
        >
          <SubmitButton variant="primary" disabled={!configured} pendingLabel="Connecting…">
            Continue with GitHub
          </SubmitButton>
        </form>
        <Link href="/">← Back to portfolio</Link>
      </section>
    </main>
  );
}
