"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locales";

/** Thin reading-progress bar and essay topbar readout for the case study page. */
export function CaseStudyProgress({ locale }: { locale: Locale }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const documentElement = document.documentElement;
      const scrollable = documentElement.scrollHeight - documentElement.clientHeight;
      const ratio = scrollable > 0 ? documentElement.scrollTop / scrollable : 0;
      setProgress(Math.min(1, Math.max(0, ratio)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const pct = Math.round(progress * 100);
  const backLabel = locale === "vi" ? "← Quay lại bảng chỉ mục" : "← Back to index ledger";

  return (
    <>
      <div
        className="progress-bar"
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})` }}
      />
      <div className="essay-topbar">
        <Link href={`/${locale}`} className="back-btn">
          {backLabel}
        </Link>
        <span className="essay-progress-readout">{pct}%</span>
      </div>
    </>
  );
}
