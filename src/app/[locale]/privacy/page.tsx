import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locales";
import { PRIVACY_POLICY_UPDATED_AT, PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { ogImageUrl } from "@/lib/seo";

export const revalidate = 86400;

export function generateStaticParams() {
  return [{ locale: "vi" }, { locale: "en" }];
}

type PageProps = { params: Promise<{ locale: string }> };

const copy = {
  vi: {
    eyebrow: "Pháp lý & quyền riêng tư",
    title: "Chính sách quyền riêng tư",
    description:
      "Cách Nguyễn Võ Quốc Dương (Nian) thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân khi bạn gửi lời nhắn qua niand.id.vn.",
    updated: `Cập nhật lần cuối: ${PRIVACY_POLICY_UPDATED_AT} · Phiên bản ${PRIVACY_POLICY_VERSION}`,
    intro:
      "Chính sách này giải thích cách Nguyễn Võ Quốc Dương (“mình”, “Nian”) thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân khi bạn gửi lời nhắn qua biểu mẫu trên niand.id.vn, phù hợp với Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.",
    sections: [
      {
        heading: "1. Chủ thể xử lý dữ liệu",
        paragraphs: [
          "Nguyễn Võ Quốc Dương — cá nhân vận hành website niand.id.vn. Mọi câu hỏi hoặc yêu cầu liên quan đến dữ liệu cá nhân, vui lòng gửi tới contact@niand.id.vn.",
        ],
      },
      {
        heading: "2. Dữ liệu mình thu thập",
        bullets: [
          "Họ tên, địa chỉ email và nội dung lời nhắn bạn gửi qua biểu mẫu liên hệ.",
          "Dự án bạn quan tâm (nếu chọn), đường dẫn trang gửi và thời điểm gửi.",
          "Trạng thái đồng ý, thời điểm đồng ý và phiên bản chính sách tại thời điểm gửi.",
          "Mã băm IP (HMAC-SHA256) dùng cho giới hạn tần suất và chống spam; mình không lưu địa chỉ IP thô trong cơ sở dữ liệu liên hệ.",
          "Nhật ký kỹ thuật của Cloudflare (như IP, user agent, thời điểm yêu cầu) để vận hành và bảo mật hệ thống, theo chính sách của Cloudflare.",
          "Thống kê truy cập ẩn danh qua Umami (nếu được bật) để biết trang nào được xem; không dùng để nhận diện cá nhân.",
        ],
      },
      {
        heading: "3. Mục đích và cơ sở pháp lý",
        paragraphs: [
          "Mình dùng dữ liệu chỉ để: (a) phản hồi lời nhắn và trao đổi về dự án bạn gửi; (b) ngăn spam, lạm dụng và bảo vệ website; (c) thống kê tổng hợp về hiệu năng trang.",
          "Cơ sở xử lý là sự đồng ý của bạn theo Điều 9 và Điều 11 Luật 91/2025/QH15 đối với biểu mẫu liên hệ, và lợi ích hợp pháp trong phòng chống spam, bảo mật. Mình không gửi bản tin quảng cáo, không bán dữ liệu và không dùng thông tin liên hệ cho mục đích tiếp thị.",
        ],
      },
      {
        heading: "4. Thời hạn lưu trữ",
        paragraphs: [
          "Lời nhắn được lưu trong thời gian cần thiết để xử lý và trao đổi, thường không quá 24 tháng kể từ lần liên hệ gần nhất, trừ khi pháp luật yêu cầu lưu lâu hơn hoặc bạn yêu cầu xóa sớm hơn. Bạn có thể yêu cầu xóa bất kỳ lúc nào.",
          "Dữ liệu giới hạn tần suất (mã băm IP) chỉ có giá trị trong cửa sổ 15 phút và 24 giờ; sau thời hạn này dữ liệu không còn được dùng để chặn gửi lặp.",
        ],
      },
      {
        heading: "5. Chia sẻ và chuyển dữ liệu ra nước ngoài",
        paragraphs: [
          "Website vận hành trên hạ tầng Cloudflare Workers, D1, R2 và Cloudflare Images của Cloudflare, Inc. (Hoa Kỳ và các trung tâm dữ liệu toàn cầu). Nếu tính năng thông báo Telegram được bật, Telegram chỉ nhận thông báo rằng có lời nhắn mới (gồm ngôn ngữ, dự án quan tâm nếu có, điểm chống spam và thời điểm) — không gửi họ tên, địa chỉ email hay nội dung lời nhắn; chi tiết được xem trong trang quản trị /admin.",
          "Dữ liệu có thể được xử lý ngoài lãnh thổ Việt Nam; mình áp dụng biện pháp bảo mật của nhà cung cấp và chỉ cấp quyền truy cập cần thiết. Mình không bán hoặc chia sẻ dữ liệu cho bên thứ ba khác vì mục đích quảng cáo.",
        ],
      },
      {
        heading: "6. Quyền của bạn",
        paragraphs: [
          "Theo Luật Bảo vệ dữ liệu cá nhân, bạn có quyền được biết, truy cập, chỉnh sửa, xóa, hạn chế xử lý, phản đối xử lý, rút lại sự đồng ý và khiếu nại về xử lý dữ liệu cá nhân.",
          "Để thực hiện các quyền này, hãy gửi email tới contact@niand.id.vn với tiêu đề “Yêu cầu dữ liệu cá nhân”. Mình sẽ phản hồi trong 1–2 ngày làm việc và xử lý trong thời hạn pháp luật quy định.",
        ],
      },
      {
        heading: "7. Bảo mật và cookie",
        paragraphs: [
          "Website dùng HTTPS, cookie lưu lựa chọn ngôn ngữ (vi/en) và localStorage phía trình duyệt; không dùng cookie quảng cáo. Khu vực /admin được bảo vệ bằng GitHub OAuth và danh sách ID được phép.",
          "Không có hệ thống nào tuyệt đối an toàn; vui lòng không gửi thông tin nhạy cảm (mật khẩu, số thẻ, dữ liệu sức khỏe…) qua biểu mẫu liên hệ.",
        ],
      },
      {
        heading: "8. Thay đổi chính sách",
        paragraphs: [
          "Khi chính sách thay đổi, mình cập nhật ngày hiệu lực và phiên bản ở đầu trang; thay đổi trọng yếu sẽ được nêu rõ. Mỗi lần gửi biểu mẫu, bạn cần tích chọn đồng ý với phiên bản chính sách đang hiển thị; nếu không đồng ý, vui lòng không gửi biểu mẫu.",
        ],
      },
    ],
    back: "← Về bảng chỉ mục",
    contact: "Liên hệ",
    note: "Chính sách này là bản công bố thông tin của cá nhân vận hành website; không phải tư vấn pháp lý.",
  },
  en: {
    eyebrow: "Legal & privacy",
    title: "Privacy Policy",
    description:
      "How Quoc Duong Nguyen (Nian) collects, uses, stores, and protects personal data when you send a message through niand.id.vn.",
    updated: `Last updated: ${PRIVACY_POLICY_UPDATED_AT} · Version ${PRIVACY_POLICY_VERSION}`,
    intro:
      "This policy explains how Quoc Duong Nguyen (“I”, “Nian”) collects, uses, stores, and protects personal data when you send a message through the form on niand.id.vn, consistent with Vietnam's Personal Data Protection Law No. 91/2025/QH15.",
    sections: [
      {
        heading: "1. Data controller",
        paragraphs: [
          "Quoc Duong Nguyen — an individual operating niand.id.vn. For any privacy question or request, email contact@niand.id.vn.",
        ],
      },
      {
        heading: "2. Data I collect",
        bullets: [
          "Your name, email address, and the message you send through the contact form.",
          "The project you are interested in (if selected), the page path, and the time of submission.",
          "Consent status, consent time, and the policy version in effect when you submit.",
          "A keyed hash of your IP address (HMAC-SHA256) for rate limiting and spam prevention; I do not store raw IP addresses in the contact database.",
          "Cloudflare technical logs (such as IP address, user agent, and request time) to operate and secure the system, under Cloudflare's policy.",
          "Anonymous analytics through Umami (when enabled) to understand which pages are viewed; not used to identify individuals.",
        ],
      },
      {
        heading: "3. Purposes and legal basis",
        paragraphs: [
          "I use the data only to: (a) reply to your message and discuss the project you sent; (b) prevent spam, abuse, and protect the website; (c) produce aggregate traffic statistics.",
          "The legal basis is your consent under Articles 9 and 11 of Law 91/2025/QH15 for the contact form, and legitimate interests in spam prevention and security. I do not send marketing newsletters, sell data, or use contact details for advertising.",
        ],
      },
      {
        heading: "4. Retention",
        paragraphs: [
          "Messages are kept for as long as needed to handle and follow up on the conversation, normally no more than 24 months from the latest contact, unless law requires a longer period or you request earlier deletion. You can ask for deletion at any time.",
          "Rate-limit data (the hashed IP) is meaningful only within the 15-minute and 24-hour windows; after that it is no longer used to block repeated submissions.",
        ],
      },
      {
        heading: "5. Sharing and cross-border transfer",
        paragraphs: [
          "The site runs on Cloudflare Workers, D1, R2, and Cloudflare Images by Cloudflare, Inc. (United States and global data centres). When the Telegram notification feature is enabled, Telegram only receives a new-message alert (language, related project if any, spam score, and time) — it does not receive your name, email address, or message content; details are viewed in the /admin console.",
          "Data may be processed outside Vietnam; I rely on the providers' security measures and grant only the access needed to operate the site. I do not sell or share data with other third parties for advertising.",
        ],
      },
      {
        heading: "6. Your rights",
        paragraphs: [
          "Under Vietnam's Personal Data Protection Law, you may request access, correction, deletion, restriction, objection to processing, withdrawal of consent, and lodge a complaint about personal data processing.",
          "To exercise these rights, email contact@niand.id.vn with the subject “Personal data request”. I will respond within 1–2 business days and handle the request within the period required by law.",
        ],
      },
      {
        heading: "7. Security and cookies",
        paragraphs: [
          "The site uses HTTPS, a language-preference cookie (vi/en), and browser localStorage; no advertising cookies are used. The /admin area is protected by GitHub OAuth and an allowlist of account IDs.",
          "No system is perfectly secure; please do not send sensitive information (passwords, card numbers, health data, etc.) through the contact form.",
        ],
      },
      {
        heading: "8. Policy changes",
        paragraphs: [
          "When this policy changes, I update the effective date and version at the top; material changes will be explained. Each time you submit the form, you must tick the consent checkbox for the version shown; if you do not agree, please do not submit the form.",
        ],
      },
    ],
    back: "← Back to the index",
    contact: "Contact",
    note: "This policy is published by the individual operating this site; it is not legal advice.",
  },
} as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const page = copy[locale];
  const image = ogImageUrl({
    title: page.title,
    subtitle: page.description,
    eyebrow: locale === "vi" ? "PHÁP LÝ & QUYỀN RIÊNG TƯ" : "LEGAL & PRIVACY",
    locale,
  });
  return {
    title: `${page.title} · Nian`,
    description: page.description,
    alternates: {
      canonical: `/${locale}/privacy`,
      languages: { vi: "/vi/privacy", en: "/en/privacy", "x-default": "/vi/privacy" },
    },
    openGraph: {
      title: page.title,
      description: page.description,
      type: "website",
      url: `/${locale}/privacy`,
      siteName: "Nian",
      locale: locale === "vi" ? "vi_VN" : "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: page.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [image],
    },
  };
}

export default async function PrivacyPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const page = copy[locale];

  return (
    <main className="container legal-page" id="main-content" tabIndex={-1}>
      <article className="legal-article">
        <header className="legal-header">
          <p className="legal-eyebrow">{page.eyebrow}</p>
          <h1>{page.title}</h1>
          <p className="legal-meta">{page.updated}</p>
          <p className="legal-intro">{page.intro}</p>
        </header>

        {page.sections.map((section) => (
          <section className="legal-section" key={section.heading}>
            <h2>{section.heading}</h2>
            {"paragraphs" in section ? (
              section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)
            ) : (
              <ul>
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <footer className="legal-footer">
          <p>{page.note}</p>
          <div className="legal-actions">
            <Link className="btn-primary" href={`/${locale}`}>
              {page.back}
            </Link>
            <a className="btn-text" href="mailto:contact@niand.id.vn">
              {page.contact}
            </a>
          </div>
        </footer>
      </article>
    </main>
  );
}
