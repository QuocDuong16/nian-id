import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CaseStudyContact } from "@/features/portfolio/case-study-contact";
import { CaseStudyProgress } from "@/features/portfolio/case-study-progress";
import { DEFER_DISPLAY_FONT_SCRIPT } from "@/features/portfolio/defer-display-font";
import {
  PLATE_SIZES,
  plateSrcSet,
  resolveProjectDetailPlate,
  resolveProjectPlate,
} from "@/features/portfolio/editorial-meta";
import { isLocale } from "@/lib/locales";
import { ogImageUrl } from "@/lib/seo";
import { env } from "@/server/env";
import {
  getPortfolio,
  getPublishedProject,
  getPublishedProjectIndex,
} from "@/server/repositories/portfolio";

export const revalidate = 3600;

export function generateStaticParams() {
  // Seed slugs are prebuilt; CMS projects added later are still rendered on
  // demand through the dynamic fallback path.
  const slugs = ["thofleur", "nian-home", "nian-id", "kestrel", "anve", "niandio"];
  return ["vi", "en"].flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const project = await getPublishedProject(locale, slug);
  if (!project) return {};
  const image = ogImageUrl({
    title: project.title,
    subtitle: project.shortSummary,
    eyebrow: `${project.plateLabel} · ${project.category}`,
    locale,
    accent: project.markColor,
  });
  return {
    title: project.seoTitle,
    description: project.seoDescription,
    alternates: {
      canonical: `/${locale}/work/${slug}`,
      languages: {
        vi: `/vi/work/${slug}`,
        en: `/en/work/${slug}`,
        "x-default": `/vi/work/${slug}`,
      },
    },
    openGraph: {
      title: project.seoTitle,
      description: project.seoDescription,
      type: "article",
      url: `/${locale}/work/${slug}`,
      siteName: "Nian",
      locale: locale === "vi" ? "vi_VN" : "en_US",
      alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
      images: [{ url: image, width: 1200, height: 630, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: project.seoTitle,
      description: project.seoDescription,
      images: [image],
    },
  };
}

export default async function CaseStudyPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [project, index, payload] = await Promise.all([
    getPublishedProject(locale, slug),
    getPublishedProjectIndex(locale),
    getPortfolio(locale),
  ]);
  if (!project) notFound();

  const position = index.findIndex((item) => item.id === project.id);
  const previous = position > 0 ? index[position - 1] : null;
  const next = position >= 0 && position < index.length - 1 ? index[position + 1] : null;
  const plate = resolveProjectPlate(project, locale);
  const detailPlate = resolveProjectDetailPlate(project.slug, locale);
  const origin = env().APP_URL;
  const pageUrl = `${origin}/${locale}/work/${project.slug}`;
  const profileUrl = `${origin}/${locale}`;
  const heroImageUrl = plate.url
    ? plate.url.startsWith("http")
      ? plate.url
      : `${origin}${plate.url}`
    : undefined;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: locale === "vi" ? "Mục lục" : "Index",
            item: profileUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: project.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "CreativeWork",
        "@id": `${pageUrl}#creativework`,
        name: project.title,
        headline: project.title,
        description: project.seoDescription,
        url: pageUrl,
        ...(heroImageUrl ? { image: [heroImageUrl] } : {}),
        inLanguage: locale === "vi" ? "vi-VN" : "en",
        genre: project.category,
        ...(project.tags.length > 0 ? { keywords: project.tags.join(", ") } : {}),
        creator: {
          "@type": "Person",
          name: payload.profile.displayName,
          url: profileUrl,
          email: payload.profile.email,
        },
        isPartOf: { "@type": "WebSite", name: "Nian", url: origin },
        ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
      },
    ],
  };

  const copy =
    locale === "vi"
      ? {
          overview: "Thông tin hồ sơ",
          onPage: "Trong bài viết",
          role: "Vai trò",
          year: "Năm",
          focus: "Trọng tâm",
          status: "Trạng thái",
          contactTitle: "Quan tâm đến cách tiếp cận này?",
          contactBody: "Nhắn vài dòng để cùng trao đổi về dự án hoặc bài toán bạn đang theo đuổi.",
          live: "Xem website",
          repository: "Mã nguồn",
          privateSource: "Mã nguồn riêng tư — có thể xem demo khi trao đổi",
          draftNote: "Hồ sơ này đang được viết tiếp — ghé lại sau để đọc phần còn lại.",
          previous: "← Hồ sơ trước",
          next: "Hồ sơ tiếp theo →",
          projects: "Chuyển bài case study",
        }
      : {
          overview: "Project facts",
          onPage: "In this essay",
          role: "Role",
          year: "Year",
          focus: "Focus",
          status: "Status",
          contactTitle: "Interested in this approach?",
          contactBody: "Send a short note to discuss a project or system you are working on.",
          live: "Visit website",
          repository: "Source",
          privateSource: "Private source — demo available on request",
          draftNote: "This case study is still in progress — check back for the next section.",
          previous: "← Previous dossier",
          next: "Next dossier →",
          projects: "Case study pagination",
        };

  const contactBySlug =
    locale === "vi"
      ? ({
          thofleur: {
            title: "Đang cần hệ thống bán hàng và vận hành riêng cho cửa hàng?",
            body: "Chia sẻ quy trình bán hàng, giao nhận và quản lý đơn hiện tại để cùng bàn hướng triển khai gọn nhẹ.",
          },
          "nian-home": {
            title: "Muốn xây một sản phẩm web tự chủ cho gia đình hoặc đội nhóm?",
            body: "Trao đổi về phạm vi dữ liệu, vai trò sử dụng và cách vận hành bạn muốn có.",
          },
          "nian-id": {
            title: "Cần một portfolio hoặc CMS song ngữ tự vận hành?",
            body: "Mình có thể tư vấn kiến trúc, giao diện và quy trình xuất bản nội dung cho website của bạn.",
          },
          kestrel: {
            title: "Đang cần một công cụ desktop Windows nhẹ, gọn và an toàn?",
            body: "Trao đổi về luồng tải xuống, gỡ cài đặt hoặc tích hợp hệ điều hành bạn muốn xây cho Windows.",
          },
          anve: {
            title: "Bạn đang xây sản phẩm di động cần đồng thuận và riêng tư ngay từ đầu?",
            body: "Cùng bàn về mô hình dữ liệu, quyền chia sẻ, độ tin cậy vị trí và trải nghiệm Android thực tế.",
          },
          niandio: {
            title: "Cần landing page dịch vụ rõ phạm vi và tối ưu chuyển đổi?",
            body: "Mình có thể giúp cấu trúc bảng giá, nội dung so sánh và luồng liên hệ minh bạch cho dịch vụ của bạn.",
          },
        } as Record<string, { title: string; body: string }>)
      : ({
          thofleur: {
            title: "Need a storefront and operations stack built around your shop?",
            body: "Share your ordering, delivery, and inventory workflow to scope a lean system together.",
          },
          "nian-home": {
            title: "Building a self-hosted product for a household or small team?",
            body: "Let's talk about data boundaries, user roles, and how you want the system to run day to day.",
          },
          "nian-id": {
            title: "Need a bilingual portfolio or self-hosted CMS?",
            body: "I can help with architecture, interface design, and an editorial workflow tailored to your site.",
          },
          kestrel: {
            title: "Need a lean, safe Windows desktop utility?",
            body: "Let's talk through download flows, safe uninstall or Windows integrations you want to build.",
          },
          anve: {
            title: "Building a mobile product where consent and privacy come first?",
            body: "Let's discuss data models, sharing permissions, location confidence, and real Android experience.",
          },
          niandio: {
            title: "Need a service landing page with clear scope and stronger conversion?",
            body: "I can help structure pricing, comparison content, and a transparent enquiry flow for your service.",
          },
        } as Record<string, { title: string; body: string }>);
  const projectContact = contactBySlug[project.slug] ?? {
    title: copy.contactTitle,
    body: copy.contactBody,
  };

  const headings = project.sections.filter((section) => section.heading);

  return (
    <div
      className="container essay-shell"
      style={{ "--active-mark": project.markColor } as CSSProperties}
    >
      <main id="main-content" tabIndex={-1}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
          }}
        />
        <article className="essay-article">
          <CaseStudyProgress locale={locale} />

          <header className="essay-hero">
            <h1 className="essay-h1">{project.title}</h1>
            <p className="essay-deck">{project.description}</p>
            <p className="essay-meta">
              <span
                className="body-dot"
                style={{ "--dot-color": project.markColor } as CSSProperties}
                aria-hidden="true"
              />
              <span className="essay-plate-num">
                {project.plateLabel} · {project.index}
              </span>
              <span>·</span>
              <span>{project.category}</span>
              {project.tags.length > 0 ? <span>· {project.tags.join(" · ")}</span> : null}
            </p>

            <div className="essay-links">
              {project.liveUrl ? (
                <a
                  className="btn-primary"
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.live} ↗
                </a>
              ) : null}
              {project.repositoryUrl ? (
                <a
                  className="btn-text"
                  href={project.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {copy.repository} ↗
                </a>
              ) : (
                <span className="essay-source-note">{copy.privateSource}</span>
              )}
            </div>

            <figure className="essay-figure">
              <div className="essay-figure-frame">
                {plate.url ? (
                  // Static srcSet covers: next/image's unoptimized branch preloads the
                  // 1200w src, which would double-download beside the chosen candidate.
                  // eslint-disable-next-line @next/next/no-img-element -- see above
                  <img
                    src={plate.url}
                    srcSet={plateSrcSet(plate.url)}
                    sizes={PLATE_SIZES}
                    alt={project.title}
                    width={1200}
                    height={900}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                  />
                ) : (
                  <div className="plate-placeholder">
                    <span className="plate-placeholder-code">{project.plateLabel}</span>
                    <span className="plate-placeholder-title">{project.title}</span>
                  </div>
                )}
              </div>
              <figcaption className="essay-figcaption">
                <span>{plate.caption}</span>
                <span className="essay-figcaption-meta">
                  {project.year} · {project.statusLabel}
                </span>
              </figcaption>
            </figure>
          </header>

          <div className="essay-grid">
            <aside className="facts-rail" aria-label={copy.overview}>
              <dl className="facts-list">
                <div className="fact-row">
                  <dt>{copy.role}</dt>
                  <dd>{project.role}</dd>
                </div>
                <div className="fact-row">
                  <dt>{copy.year}</dt>
                  <dd>{project.year}</dd>
                </div>
                <div className="fact-row">
                  <dt>{copy.focus}</dt>
                  <dd>{project.focus}</dd>
                </div>
                <div className="fact-row">
                  <dt>{copy.status}</dt>
                  <dd>{project.statusLabel}</dd>
                </div>
              </dl>

              {headings.length > 1 ? (
                <nav className="case-index" aria-label={copy.onPage}>
                  <p className="toc-title">{copy.onPage}</p>
                  <ul className="toc-list">
                    {headings.map((section, idx) => (
                      <li key={section.id}>
                        <a className="toc-link" href={`#section-${section.id}`}>
                          {String(idx + 1).padStart(2, "0")}. {section.heading}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </aside>

            <div className="essay-prose">
              <blockquote className="essay-highlight-box">
                <p>{project.highlight}</p>
              </blockquote>

              {detailPlate ? (
                <figure className="essay-detail-figure">
                  <Image
                    src={detailPlate.url}
                    alt={detailPlate.caption}
                    width={detailPlate.width}
                    height={detailPlate.height}
                    sizes="(max-width: 900px) 100vw, 620px"
                    fetchPriority="low"
                    unoptimized
                  />
                  <figcaption className="essay-caption">{detailPlate.caption}</figcaption>
                </figure>
              ) : null}

              {project.sections.map((section) => (
                <section
                  className="essay-section"
                  id={`section-${section.id}`}
                  data-kind={section.kind}
                  key={section.id}
                >
                  {section.heading ? <h2>{section.heading}</h2> : null}
                  {section.mediaUrl ? (
                    <figure>
                      <Image
                        src={section.mediaUrl}
                        alt={section.caption || section.heading || project.title}
                        width={section.mediaWidth ?? 1600}
                        height={section.mediaHeight ?? 900}
                        sizes="(max-width: 900px) 100vw, 760px"
                        unoptimized
                      />
                      {section.caption ? (
                        <figcaption className="essay-caption">{section.caption}</figcaption>
                      ) : null}
                    </figure>
                  ) : null}
                  {section.bodyMarkdown ? (
                    <div className="prose">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                        {section.bodyMarkdown}
                      </ReactMarkdown>
                    </div>
                  ) : null}
                  {section.caption && !section.mediaUrl ? (
                    <p className="essay-caption">{section.caption}</p>
                  ) : null}
                </section>
              ))}

              {project.sections.length < 2 ? (
                <p className="essay-draft-note" role="note">
                  {copy.draftNote}
                </p>
              ) : null}
            </div>
          </div>

          <section className="essay-contact-panel" aria-labelledby="essay-contact-heading">
            <div>
              <h2 id="essay-contact-heading">{projectContact.title}</h2>
              <p>{projectContact.body}</p>
            </div>
            <CaseStudyContact locale={locale} projectId={project.id} projectTitle={project.title} />
          </section>

          {previous || next ? (
            <nav className="essay-pager" aria-label={copy.projects}>
              {previous ? (
                <Link className="pager-card" href={`/${locale}/work/${previous.slug}`}>
                  <span className="pager-dir">{copy.previous}</span>
                  <span className="pager-title">
                    <span
                      className="body-dot"
                      style={{ "--dot-color": previous.markColor } as CSSProperties}
                      aria-hidden="true"
                    />
                    {previous.title}
                  </span>
                </Link>
              ) : null}
              {next ? (
                <Link className="pager-card is-next" href={`/${locale}/work/${next.slug}`}>
                  <span className="pager-dir">{copy.next}</span>
                  <span className="pager-title">
                    {next.title}
                    <span
                      className="body-dot"
                      style={{ "--dot-color": next.markColor } as CSSProperties}
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              ) : null}
            </nav>
          ) : null}
        </article>
      </main>
      {/* Last child of the page root: on client-side navigations the deferred
          font stack is scoped to this element rather than to <html>. */}
      <script dangerouslySetInnerHTML={{ __html: DEFER_DISPLAY_FONT_SCRIPT }} />
    </div>
  );
}
