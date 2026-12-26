"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { resolveProjectPlate, type ProjectGroup } from "@/features/portfolio/editorial-meta";
import { useEditorialShell } from "@/features/portfolio/editorial-shell";
import type { PortfolioExperiencePayload } from "@/features/portfolio/types";

type FilterKey = "all" | ProjectGroup;

export function PortfolioExperience({ payload }: { payload: PortfolioExperiencePayload }) {
  const { locale, profile, projects } = payload;
  const { openAbout } = useEditorialShell();
  const [filter, setFilter] = useState<FilterKey>("all");

  const filteredProjects = useMemo(
    () => (filter === "all" ? projects : projects.filter((project) => project.group === filter)),
    [filter, projects],
  );

  const firstProject = projects[0];
  const locationLabel =
    locale === "vi"
      ? profile.location
      : profile.location === "Việt Nam"
        ? "Vietnam"
        : profile.location;
  const counts = useMemo(
    () => ({
      all: projects.length,
      product: projects.filter((project) => project.group === "product").length,
      design: projects.filter((project) => project.group === "design").length,
      creative: projects.filter((project) => project.group === "creative").length,
    }),
    [projects],
  );
  const copy =
    locale === "vi"
      ? {
          readFirst: "Đọc hồ sơ đầu tiên →",
          heroAbout: "Đọc thêm về Nian",
          ledgerHeading: "Bảng chỉ mục dự án",
          dossierUnit: "HỒ SƠ",
          filterLabel: "Lọc dự án",
          filters: [
            { key: "all", label: "Tất cả" },
            { key: "product", label: "Sản phẩm" },
            { key: "design", label: "Thiết kế" },
            { key: "creative", label: "Lập trình sáng tạo" },
          ] as const,
          colProject: "Dự án",
          colRole: "Vai trò · Trọng tâm",
          colYear: "Năm",
          hoverHint:
            "Rê chuột hoặc nhấn Tab qua từng dòng để xem trước bản in — mở một dự án để đọc bài viết.",
          techNote: "Mục lục tĩnh · Hiển thị tức thì",
          previewAria: "Xem trước hồ sơ dự án",
          openEssay: "Đọc tiểu luận →",
          emptyProjects: "Không có hồ sơ nào trong nhóm này.",
          viewAll: "Xem tất cả dự án",
        }
      : {
          readFirst: "Read first dossier →",
          heroAbout: "More about Nian",
          ledgerHeading: "Project Index Ledger",
          dossierUnit: filteredProjects.length === 1 ? "DOSSIER" : "DOSSIERS",
          filterLabel: "Filter projects",
          filters: [
            { key: "all", label: "All" },
            { key: "product", label: "Product" },
            { key: "design", label: "Design" },
            { key: "creative", label: "Creative code" },
          ] as const,
          colProject: "Project",
          colRole: "Role · Focus",
          colYear: "Year",
          hoverHint:
            "Hover or Tab across any row to preview its plate — open any project for the full essay.",
          techNote: "Static index · Instant preview",
          previewAria: "Project plate preview",
          openEssay: "Read essay →",
          emptyProjects: "No dossiers in this category.",
          viewAll: "View all projects",
        };

  const totalCount = String(projects.length).padStart(2, "0");
  const filteredCount = String(filteredProjects.length).padStart(2, "0");

  return (
    <main className="container" id="main-content" tabIndex={-1}>
      <div className="issue-meta-strip">
        <div className="availability-pill">
          <span
            className={`avail-dot${profile.acceptingWork ? "" : " is-quiet"}`}
            aria-hidden="true"
          />
          <span>{profile.availabilityLabel}</span>
        </div>
        <div>
          {profile.displayName} · {profile.professionalTitle} · {locationLabel} ({profile.timezone})
        </div>
      </div>

      <section className="hero-editorial" aria-labelledby="hero-heading">
        <h1 className="hero-h1" id="hero-heading">
          {profile.heroTitle} <em>{profile.heroAccent}</em>
        </h1>
        <div className="hero-aside">
          <p className="hero-intro">{profile.heroIntro}</p>
          <div className="hero-actions">
            {firstProject ? (
              <Link className="btn-primary" href={`/${locale}/work/${firstProject.slug}`}>
                {copy.readFirst}
              </Link>
            ) : null}
            <button type="button" className="btn-text" onClick={openAbout}>
              {copy.heroAbout}
            </button>
          </div>
        </div>
      </section>

      <div className="ledger-toolbar" id="projects">
        <h2 className="ledger-label">
          <span>{copy.ledgerHeading}</span>
          <span className="ledger-count">
            {filteredCount} {copy.dossierUnit}
          </span>
        </h2>
        <div className="filter-group" role="group" aria-label={copy.filterLabel}>
          {copy.filters
            .filter((item) => item.key === "all" || counts[item.key] > 0)
            .map((item) => {
              const count = counts[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className="filter-chip"
                  aria-pressed={filter === item.key}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}
                  <span className="filter-count">{String(count).padStart(2, "0")}</span>
                </button>
              );
            })}
        </div>
      </div>

      <div className="ledger-layout">
        <div>
          <div className="ledger-head" aria-hidden="true">
            <span>№</span>
            <span>{copy.colProject}</span>
            <span className="col-role">{copy.colRole}</span>
            <span className="col-year">{copy.colYear}</span>
            <span />
          </div>

          {filteredProjects.length > 0 ? (
            <ul className="ledger-list">
              {filteredProjects.map((project) => (
                <li className="ledger-item" key={project.id}>
                  <Link
                    href={`/${locale}/work/${project.slug}`}
                    className="ledger-row"
                    data-slug={project.slug}
                  >
                    <span className="row-num">
                      <span
                        className="body-dot"
                        style={{ "--dot-color": project.markColor } as React.CSSProperties}
                        aria-hidden="true"
                      />
                      {project.index}
                    </span>
                    <span className="row-title-wrap">
                      <span className="row-title">{project.title}</span>
                      <span className="row-sub">{project.shortSummary}</span>
                    </span>
                    <span className="row-role">
                      <strong>{project.role}</strong>
                      {project.focus}
                    </span>
                    <span className="row-year">{project.year}</span>
                    <span className="row-arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ledger-empty-block">
              <p className="ledger-empty">{copy.emptyProjects}</p>
              <button type="button" className="btn-text" onClick={() => setFilter("all")}>
                {copy.viewAll}
              </button>
            </div>
          )}

          <div className="ledger-footnote">
            <span>{copy.hoverHint}</span>
            <span className="ledger-tech-note">{copy.techNote}</span>
          </div>
        </div>

        <aside className="preview-stage" aria-label={copy.previewAria}>
          <div className="preview-stack">
            {filteredProjects.map((project, index) => {
              const plate = resolveProjectPlate(project, locale);
              return (
                <div
                  key={project.id}
                  className={`preview-card${index === 0 ? " is-default" : ""}`}
                  data-slug={project.slug}
                >
                  <div className="plate-meta-top">
                    <span>
                      {project.plateLabel} · {project.index}/{totalCount}
                    </span>
                    <span>{project.statusLabel}</span>
                  </div>

                  <div className="plate-frame">
                    {plate.url ? (
                      <Image
                        src={plate.url}
                        alt={project.title}
                        width={1200}
                        height={900}
                        loading={index === 0 ? "eager" : "lazy"}
                        fetchPriority={index === 0 ? "high" : "auto"}
                        unoptimized
                      />
                    ) : (
                      <div className="plate-placeholder">
                        <span className="plate-placeholder-code">{project.plateLabel}</span>
                        <span className="plate-placeholder-title">{project.title}</span>
                      </div>
                    )}
                  </div>

                  <div
                    className="data-mark-bar"
                    style={{ "--mark-color": project.markColor } as React.CSSProperties}
                  />
                  <div className="preview-cat">{project.category}</div>
                  <p className="preview-desc">{project.description}</p>
                  {project.tags.length > 0 ? (
                    <div className="chip-row">
                      {project.tags.map((tag) => (
                        <span className="cap-chip" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="preview-foot">
                    <span>
                      {project.role} · {project.year}
                    </span>
                    <span>{copy.openEssay}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </main>
  );
}
