"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Locale } from "@/lib/locales";

const ContactPanel = dynamic(
  () => import("@/features/contact/contact-panel").then((module) => module.ContactPanel),
  { ssr: false },
);

export function CaseStudyContact({
  locale,
  formToken,
  projectId,
  projectTitle,
}: {
  locale: Locale;
  formToken: string;
  projectId: string;
  projectTitle: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn-primary" onClick={() => setOpen(true)}>
        {locale === "vi" ? "Bắt đầu trò chuyện" : "Start a conversation"}
      </button>
      {open ? (
        <ContactPanel
          locale={locale}
          formToken={formToken}
          projectId={projectId}
          projectTitle={projectTitle}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
