"use client";

import { authButtonClasses } from "@/components/auth/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={authButtonClasses.primary + " print:hidden"}>
      Print or save as PDF
    </button>
  );
}
