"use client";

import { useState } from "react";

export function StickyShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = () => {
    const captureSection = document.getElementById("email-report-capture");
    if (captureSection) {
      captureSection.scrollIntoView({ behavior: "smooth", block: "center" });
      const emailInput = document.getElementById("lead-email");
      if (emailInput instanceof HTMLInputElement) {
        emailInput.focus({ preventScroll: true });
      }
      return;
    }

    if (typeof window !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="pointer-events-none sticky bottom-4 z-20 flex justify-end">
      <button
        type="button"
        onClick={handleShare}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 text-amber-400"
        >
          <path d="M13 4.5a2.5 2.5 0 1 1 .702 1.737L6.97 9.604a2.518 2.518 0 0 1 0 .792l6.733 3.367a2.5 2.5 0 1 1-.671 1.341l-6.733-3.367a2.5 2.5 0 1 1 0-3.475l6.733-3.366A2.52 2.52 0 0 1 13 4.5Z" />
        </svg>
        <span>{copied ? "Report Link Copied" : "Share Report"}</span>
      </button>
    </div>
  );
}
