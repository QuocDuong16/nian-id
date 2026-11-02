import Link from "next/link";

export default function NotFound() {
  return (
    <main className="simple-state" id="main-content">
      <p>404</p>
      <h1>Không tìm thấy quỹ đạo này.</h1>
      <Link className="btn-primary" href="/vi">
        Trở về Hệ Mặt Trời
      </Link>
    </main>
  );
}
