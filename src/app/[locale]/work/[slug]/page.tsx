import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "@/components/icon";
import { CaseStudyProgress } from "@/features/portfolio/case-study-progress";
import { LocaleSwitchLink } from "@/features/portfolio/locale-switch-link";
import { isLocale } from "@/lib/locales";
import { getPublishedProject } from "@/server/repositories/portfolio";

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
  const project = await getPublishedProject(locale, slug);
  if (!project) notFound();

  const copy =
    locale === "vi"
      ? {
          back: "Trở lại vũ trụ",
          overview: "Tổng quan dự án",
          role: "Vai trò",
          year: "Năm",
          focus: "Trọng tâm",
          status: "Trạng thái",
        }
      : {
          back: "Back to the universe",
          overview: "Project overview",
          role: "Role",
          year: "Year",
          focus: "Focus",
          status: "Status",
        };

  return (
    <main
      className="case-shell"
      id="main-content"
      {...(project.bodyKey ? { "data-theme": project.bodyKey } : {})}
    >
      <CaseStudyProgress />
      <nav className="case-nav">
        <Link href={`/${locale}`}>
          <Icon name="arrow" /> {copy.back}
        </Link>
        <LocaleSwitchLink locale={locale} href={`/${locale === "vi" ? "en" : "vi"}/work/${slug}`} />
      </nav>
      <article className="case-study">
        <header className="case-hero">
          <p className="eyebrow">
            {project.category} · {project.orbitLabel}
          </p>
          <h1>{project.title}</h1>
          <p>{project.description}</p>
          <div className="project-tags">
            {project.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </header>
        <section className="case-facts" aria-label={copy.overview}>
          <div>
            <span>{copy.role}</span>
            <strong>{project.role}</strong>
          </div>
          <div>
            <span>{copy.year}</span>
            <strong>{project.year}</strong>
          </div>
          <div>
            <span>{copy.focus}</span>
            <strong>{project.focus}</strong>
          </div>
          <div>
            <span>{copy.status}</span>
            <strong>{project.statusLabel}</strong>
          </div>
        </section>
        <blockquote>{project.highlight}</blockquote>
        {project.sections.map((section) => (
          <section className={`case-section section-${section.kind}`} key={section.id}>
            {section.heading ? <h2>{section.heading}</h2> : null}
            {section.mediaUrl ? (
              <Image
                src={section.mediaUrl}
                alt={section.caption}
                width={section.mediaWidth ?? 1600}
                height={section.mediaHeight ?? 900}
                sizes="(max-width: 900px) 100vw, 900px"
                unoptimized
              />
            ) : null}
            {section.bodyMarkdown ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                {section.bodyMarkdown}
              </ReactMarkdown>
            ) : null}
            {section.caption ? <small>{section.caption}</small> : null}
          </section>
        ))}
      </article>
    </main>
  );
}
