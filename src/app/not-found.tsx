import Link from "next/link";
import { headers } from "next/headers";

export default async function NotFound() {
  const locale = (await headers()).get("x-portfolio-locale") === "en" ? "en" : "vi";
  const copy =
    locale === "en"
      ? {
          title: "This orbit does not exist.",
          back: "Back to the Solar System",
        }
      : {
          title: "Không tìm thấy quỹ đạo này.",
          back: "Trở về Hệ Mặt Trời",
        };

  return (
    <main className="simple-state" id="main-content" tabIndex={-1}>
      <p>404</p>
      <h1>{copy.title}</h1>
      <Link className="btn-primary" href={`/${locale}`}>
        {copy.back}
      </Link>
    </main>
  );
}
