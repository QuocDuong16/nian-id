"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LocaleNotFound() {
  const pathname = usePathname();
  const isEnglish = pathname === "/en" || pathname.startsWith("/en/");
  const copy = isEnglish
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
