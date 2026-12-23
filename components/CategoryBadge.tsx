"use client";

import { memo } from "react";
import { useLang } from "@/lib/lang-context";
import { catLabel } from "@/components/HomeClient";

export const CategoryBadge = memo(function CategoryBadge({
  category,
}: {
  category: string;
}) {
  const { t } = useLang();
  return (
    <span
      className={`art-Generic art-${category} inline-flex items-center whitespace-nowrap shrink-0 px-2 py-0.5 mono text-[10px] font-medium tracking-[0.16em] uppercase rounded-none`}
      style={{
        backgroundColor: "var(--ap)", color: "var(--ai)",
      }}
    >
      {catLabel(category, t)}
    </span>
  );
});
