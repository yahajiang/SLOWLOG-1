import React from "react";

// 统一空态（v0.3 细节统一）：dashed 直角卡 + 印章符号 + 标题 + 提示 + 可选行动出口。
// 归档空态 / 搜索无果 / 标签空集等处复用，替代各处手写的纯文字空态。
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border border-dashed border-[var(--yh-border)]/80 px-8 py-14 text-center rounded-none">
      <p className="serif italic text-[20px] text-[var(--yh-muted)]/70 mb-2" aria-hidden>
        ∅
      </p>
      <p className="serif text-[16px] font-medium text-[var(--yh-text)]">{title}</p>
      {hint && <p className="text-[13px] text-[var(--yh-muted)] mt-1.5">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
