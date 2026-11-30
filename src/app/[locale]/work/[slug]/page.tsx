import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CaseStudyContact } from "@/features/portfolio/case-study-contact";
import { CaseStudyProgress } from "@/features/portfolio/case-study-progress";
import { resolveProjectPlate } from "@/features/portfolio/editorial-meta";
import { isLocale } from "@/lib/locales";
import { getPublishedProject, getPublishedProjectIndex } from "@/server/repositories/portfolio";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const project = await getPublishedProject(locale, slug);
  if (!project) return {};
  return {
    title: project.seoTitle,
    description: project.seoDescription,
    alternates: {
      canonical: `/${locale}/work/${slug}`,
      languages: { vi: `/vi/work/${slug}`, en: `/en/work/${slug}` },
    },
    openGraph: { title: project.seoTitle, description: project.seoDescription, type: "article" },
  };
}

export default async function CaseStudyPage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [project, index] = await Promise.all([
    getPublishedProject(locale, slug),
    getPublishedProjectIndex(locale),
  ]);
  if (!project) notFound();

  const position = index.findIndex((item) => item.id === project.id);
  const previous = position > 0 ? index[position - 1] : null;
  const next = position >= 0 && position < index.length - 1 ? index[position + 1] : null;
  const plate = resolveProjectPlate(project, locale);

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
          draftNote: "Case study này đang được viết thêm — ghé lại sau để đọc phần tiếp theo.",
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
          draftNote: "This case study is still being written — check back for the next part.",
          previous: "← Previous dossier",
          next: "Next dossier →",
          projects: "Case study pagination",
        };

  const headings = project.sections.filter((section) => section.heading);

  return (
    <div
      className="container essay-shell"
      style={{ "--active-mark": project.markColor } as CSSProperties}
    >
      <main id="main-content" tabIndex={-1}>
        <article className="essay-article">
          <CaseStudyProgress locale={locale} />

          <header className="essay-hero">
            <h1 className="essay-h1">{project.title}</h1>
            <p className="essay-deck">{project.description}</p>
            <p className="essay-kicker">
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

            <figure className="essay-figure">
              <div className="essay-figure-frame">
                {plate.url ? (
                  <Image
                    src={plate.url}
                    alt={project.title}
                    width={1600}
                    height={900}
                    unoptimized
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
              <h2 id="essay-contact-heading">{copy.contactTitle}</h2>
              <p>{copy.contactBody}</p>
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
    </div>
  );
}
