import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { adminGithubIds, env } from "@/server/env";

const config = env();
const githubConfigured = Boolean(config.AUTH_GITHUB_ID && config.AUTH_GITHUB_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: config.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: githubConfigured
    ? [
        GitHub({
          clientId: config.AUTH_GITHUB_ID!,
          clientSecret: config.AUTH_GITHUB_SECRET!,
        }),
      ]
    : [],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "github") return false;
      const githubId = profile?.id;
      return githubId !== undefined && adminGithubIds().has(String(githubId));
    },
    async jwt({ token, profile }) {
      if (profile?.id !== undefined) token.githubId = String(profile.id);
      return token;
    },
    async session({ session, token }) {
      session.user.githubId = token.githubId === undefined ? "" : String(token.githubId);
      return session;
    },
  },
  pages: { signIn: "/admin/login", error: "/admin/login" },
});

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
