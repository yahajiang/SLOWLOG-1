import type { NextRequest } from "next/server"
import type { Session } from "next-auth"
import { apiError } from "./api-utils"
import { auth } from "./auth"

// ── 账号角色（Web 后台）───────────────────────────────────────
//
// `role` 只有两个值，判定唯一入口是本文件：
// - `admin` —— 站点作者：可进 Web 后台；
// - `reader` —— 只读账号：不可进后台。
//
// 原 App 配套引入的 `reader` 自助注册、令牌作用域（sync/admin）、Bearer
// 鉴权均已随 App 端移除；本文件仅保留 Web 后台会话鉴权。
//
// ⚠️ 缺省是 `admin` 而不是 `reader`：存量行全是作者，默认成 reader 会在
// `db push` 的那一刻把现有管理员锁在门外。
export const ROLE_ADMIN = "admin"
export const ROLE_READER = "reader"
export type UserRole = typeof ROLE_ADMIN | typeof ROLE_READER

export function isUserRole(v: unknown): v is UserRole {
  return v === ROLE_ADMIN || v === ROLE_READER
}

/** 会话里有没有后台管理权限。缺 role = 历史 JWT，按作者处理，避免锁门。 */
export function sessionIsAdmin(session: Session | null | undefined): boolean {
  const role = (session?.user as { role?: string } | undefined)?.role
  return role !== ROLE_READER
}

/**
 * 后台管理门禁：仅 Cookie 会话（且账号不是 `reader`）。不再接受 Bearer 令牌。
 *
 * `_req` 保留在签名里是为了让 15+ 处调用点（`requireAdminAuth(req)`）零改动；
 * 会话一律由 `auth()` 从 cookie 读，请求对象本身不参与判定。
 */
export async function requireAdminAuth(
  _req?: NextRequest | Request,
): Promise<
  | { ok: true; kind: "session"; session: Session }
  | { ok: false; reason: "missing" | "role" }
> {
  const session = await auth()
  if (session) {
    if (!sessionIsAdmin(session as Session)) return { ok: false, reason: "role" }
    return { ok: true, kind: "session", session: session as Session }
  }
  return { ok: false, reason: "missing" }
}

/** 门禁失败 → 统一错误响应。 */
export function adminAuthError(reason: "missing" | "role") {
  switch (reason) {
    case "missing":
      return apiError(401, "未登录", "unauthenticated")
    case "role":
      return apiError(403, "该账号是只读账号，没有后台管理权限", "forbidden_role")
    default:
      return apiError(401, "登录状态已失效，请重新登录", "unauthenticated")
  }
}
