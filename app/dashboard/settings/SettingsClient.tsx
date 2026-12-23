"use client"
import { useLang } from "@/lib/lang-context"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { SettingsForm } from "@/components/dashboard/SettingsForm"

export default function SettingsPage() {
  const { t, lang } = useLang()
  const zh = lang === "zh"
  return (
    <div className="max-w-[1320px] mx-auto space-y-6 section-in">
      <div className="pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "系统配置 · SETTINGS" : "STUDIO · SETTINGS"}
          subtitle={
            zh
              ? "站点元数据、页脚链接、阅读默认外观与管理员凭证"
              : "Site metadata, footer links, default reading appearance, and account security"
          }
        >
          {t.dashSettings}
        </AdminTitle>
      </div>
      <SettingsForm />
    </div>
  )
}
