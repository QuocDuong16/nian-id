import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="simple-state" id="main-content" tabIndex={-1}>
      <p>404</p>
      <h1>This admin page does not exist.</h1>
      <Link className="btn-primary" href="/admin">
        Back to the dashboard
      </Link>
    </main>
  );
}
