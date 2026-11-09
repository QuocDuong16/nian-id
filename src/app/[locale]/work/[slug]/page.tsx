import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "@/components/icon";
import { CaseOrbitPlate } from "@/features/portfolio/case-orbit-plate";
import { CaseStudyContact } from "@/features/portfolio/case-study-contact";
import { CaseStudyProgress } from "@/features/portfolio/case-study-progress";
import { LocaleSwitchLink } from "@/features/portfolio/locale-switch-link";
import { isLocale } from "@/lib/locales";
import { getPublishedProject, getPublishedProjectIndex } from "@/server/repositories/portfolio";
import { createContactToken } from "@/server/services/contact-token";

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
  const [project, index, contactToken] = await Promise.all([
    getPublishedProject(locale, slug),
    getPublishedProjectIndex(locale),
    createContactToken(),
  ]);
  if (!project) notFound();

  const position = index.findIndex((item) => item.id === project.id);
  const previous = position > 0 ? index[position - 1] : null;
  const next = position >= 0 && position < index.length - 1 ? index[position + 1] : null;

  const copy =
    locale === "vi"
      ? {
          back: "Trở lại vũ trụ",
          overview: "Tổng quan dự án",
          onPage: "Trong trang này",
          role: "Vai trò",
          year: "Năm",
          focus: "Trọng tâm",
          status: "Trạng thái",
          orbit: "Quỹ đạo",
          contactTitle: "Bắt đầu một cuộc trò chuyện",
          contactBody: "Một lời nhắn thật về điều bạn đang nghĩ gì.",
          draftNote: "Case study này đang được viết thêm — ghé lại sau để đọc phần tiếp theo.",
          previous: "Dự án trước",
          next: "Dự án tiếp",
          projects: "Danh sách dự án",
          nav: "Điều hướng case study",
        }
      : {
          back: "Back to the universe",
          overview: "Project overview",
          onPage: "On this page",
          role: "Role",
          year: "Year",
          focus: "Focus",
          status: "Status",
          orbit: "Orbit",
          contactTitle: "Start a conversation",
          contactBody: "A real message about what you are thinking.",
          draftNote: "This case study is still being written — check back for the next part.",
          previous: "Previous project",
          next: "Next project",
          projects: "Project index",
          nav: "Case study navigation",
        };

  const headings = project.sections.filter((section) => section.heading);
  // Server component: one epoch per request, serialized into the RSC payload,
  // so the purity rule's render-time concern does not apply.
  // eslint-disable-next-line react-hooks/purity
  const renderedAt = Date.now();

  return (
    <div className="case-shell" {...(project.bodyKey ? { "data-theme": project.bodyKey } : {})}>
      <CaseStudyProgress />
      <nav className="case-nav" aria-label={copy.nav}>
        <Link href={`/${locale}`}>
          <Icon name="arrow" /> {copy.back}
        </Link>
        <LocaleSwitchLink
          className="locale-link"
          locale={locale}
          href={`/${locale === "vi" ? "en" : "vi"}/work/${slug}`}
        />
      </nav>

      <main id="main-content" tabIndex={-1}>
        <article className="case-study">
          <header className="case-hero">
            <h1>{project.title}</h1>
            <p className="case-lead">{project.description}</p>
            <p className="case-meta">
              <span className={`body-mark body-${project.bodyKey ?? "sun"}`} aria-hidden="true" />
              <span>{project.category}</span>
              {project.tags.length ? <span>· {project.tags.join(" · ")}</span> : null}
            </p>
          </header>

          {project.bodyKey ? (
            <CaseOrbitPlate
              locale={locale}
              bodyKey={project.bodyKey}
              projectTitle={project.title}
              renderedAt={renderedAt}
            />
          ) : null}

          <div className="case-layout">
            <aside className="case-rail">
              <dl className="case-facts" aria-label={copy.overview}>
                <div>
                  <dt>{copy.role}</dt>
                  <dd>{project.role}</dd>
                </div>
                <div>
                  <dt>{copy.year}</dt>
                  <dd>{project.year}</dd>
                </div>
                <div>
                  <dt>{copy.focus}</dt>
                  <dd>{project.focus}</dd>
                </div>
                <div>
                  <dt>{copy.status}</dt>
                  <dd>{project.statusLabel}</dd>
                </div>
                <div>
                  <dt>{copy.orbit}</dt>
                  <dd>{project.orbitLabel}</dd>
                </div>
              </dl>

              {headings.length > 1 ? (
                <nav className="case-index" aria-label={copy.onPage}>
                  <h2>{copy.onPage}</h2>
                  <ul>
                    {headings.map((section) => (
                      <li key={section.id}>
                        <a href={`#section-${section.id}`}>{section.heading}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </aside>

            <div className="case-body">
              <blockquote className="case-quote">{project.highlight}</blockquote>
              {project.sections.map((section) => (
                <section
                  className="case-section"
                  id={`section-${section.id}`}
                  data-kind={section.kind}
                  key={section.id}
                >
                  {section.heading ? <h2>{section.heading}</h2> : null}
                  {section.mediaUrl ? (
                    <figure>
                      <Image
                        src={section.mediaUrl}
                        alt={section.caption}
                        width={section.mediaWidth ?? 1600}
                        height={section.mediaHeight ?? 900}
                        sizes="(max-width: 900px) 100vw, 760px"
                        unoptimized
                      />
                      {section.caption ? (
                        <figcaption className="case-caption">{section.caption}</figcaption>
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
                    <p className="case-caption">{section.caption}</p>
                  ) : null}
                </section>
              ))}
              {/* A thin reading body must say so honestly instead of looking
                  like the whole story: one quiet status line under one or zero
                  written sections. */}
              {project.sections.length < 2 ? (
                <p className="case-draft-note" role="note">
                  {copy.draftNote}
                </p>
              ) : null}
            </div>
          </div>

          <footer className="case-foot">
            <div className="case-contact">
              <div>
                <h2>{copy.contactTitle}</h2>
                <p>{copy.contactBody}</p>
              </div>
              <CaseStudyContact
                locale={locale}
                formToken={contactToken}
                projectId={project.id}
                projectTitle={project.title}
              />
            </div>
            {previous || next ? (
              <nav className="case-next" aria-label={copy.projects}>
                {previous ? (
                  <Link href={`/${locale}/work/${previous.slug}`}>
                    <span>{copy.previous}</span>
                    <strong>{previous.title}</strong>
                  </Link>
                ) : null}
                {next ? (
                  <Link className="is-next" href={`/${locale}/work/${next.slug}`}>
                    <span>{copy.next}</span>
                    <strong>{next.title}</strong>
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </footer>
        </article>
      </main>
    </div>
  );
}
