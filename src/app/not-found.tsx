import Link from "next/link";
import { headers } from "next/headers";

export default async function NotFound() {
  const requestHeaders = await headers();
  const isAdmin = requestHeaders.get("x-portfolio-admin") === "1";
  const locale = requestHeaders.get("x-portfolio-locale") === "en" ? "en" : "vi";
  const copy = isAdmin
    ? {
        title: "This admin page does not exist.",
        back: "Back to the dashboard",
        href: "/admin",
      }
    : locale === "en"
      ? {
          title: "This dossier does not exist.",
          back: "Back to the index",
          href: "/en",
        }
      : {
          title: "Không tìm thấy hồ sơ này.",
          back: "Về bảng chỉ mục",
          href: "/vi",
        };

  return (
    <main className="simple-state" id="main-content" tabIndex={-1}>
      <p>404</p>
      <h1>{copy.title}</h1>
      <Link className="btn-primary" href={copy.href}>
        {copy.back}
      </Link>
    </main>
  );
}
