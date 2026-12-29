import Link from "next/link";
import { DocumentChrome } from "@/features/portfolio/document-chrome";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

// Unprefixed unknown paths (e.g. /g) never reach [locale]/layout.tsx, so they
// fall through to this root boundary instead of Vinext's built-in English 404.
// Global-not-found responses skip root layouts, hence the local CSS + chrome.
export default function RootNotFound() {
  return (
    <div className={fontVariables}>
      <DocumentChrome locale="vi" isAdmin={false} />
      <main className="simple-state" id="main-content" tabIndex={-1}>
        <p>404</p>
        <h1>Không tìm thấy trang này.</h1>
        <div className="hero-actions">
          <Link className="btn-primary" href="/vi">
            Về bảng chỉ mục
          </Link>
          <Link className="btn-text" href="/en">
            English edition →
          </Link>
        </div>
      </main>
    </div>
  );
}
