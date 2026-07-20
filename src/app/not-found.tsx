import Link from "next/link";

export default function NotFound() {
  return (
    <main className="simple-state">
      <p className="eyebrow">404 · LOST IN SPACE</p>
      <h1>Không tìm thấy quỹ đạo này.</h1>
      <Link className="primary-btn" href="/vi">
        Trở về Hệ Mặt Trời
      </Link>
    </main>
  );
}
