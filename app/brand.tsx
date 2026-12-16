"use client";
import { useLanguage } from "./language";
export function Brand() {
  const { t } = useLanguage();
  return (
    <a className="brand" href="/" title={t("Startseite")}>
      <svg
        aria-hidden="true"
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="currentColor"
      >
        <path d="M1 34V11l8 8v15zM1 2h10l24 24v8H25L1 10zM27 2h8v20l-8-8z" />
      </svg>
      Nucleus<span>AI</span>
    </a>
  );
}
