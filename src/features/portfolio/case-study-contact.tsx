"use client";

import { useEditorialShell } from "@/features/portfolio/editorial-shell";
import type { Locale } from "@/lib/locales";

export function CaseStudyContact({
  locale,
  projectId,
  projectTitle,
}: {
  locale: Locale;
  projectId: string;
  projectTitle: string;
}) {
  const { openContact } = useEditorialShell();

  return (
    <button
      type="button"
      className="btn-primary"
      onClick={() => openContact({ id: projectId, title: projectTitle })}
    >
      {locale === "vi" ? "Trao đổi về dự án này →" : "Discuss this project →"}
    </button>
  );
}
