"use client";

import { useEffect, useState } from "react";

/** Thin reading-progress bar for the case study page. */
export function CaseStudyProgress() {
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

  return (
    <div className="case-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}
