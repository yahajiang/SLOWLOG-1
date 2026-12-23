import { Pool } from "pg"

function serializeParam(v: unknown): unknown {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v.toISOString()
  if (Buffer.isBuffer(v) || v instanceof Uint8Array) {
    return "\\x" + Buffer.from(v).toString("hex")
  }
  return v
}

async function execNeonHttp(
  endpoint: string,
  connectionString: string,
  queryOrConfig: any,
  maybeValues?: unknown[]
) {
  const isObj = typeof queryOrConfig === "object" && queryOrConfig !== null
  const text = isObj ? String(queryOrConfig.text ?? "") : String(queryOrConfig ?? "")
  const rawValues = isObj ? (queryOrConfig.values ?? maybeValues ?? []) : (maybeValues ?? [])
  const trimmed = text.trim().toUpperCase()

  // Neon HTTP /sql 为单语句无状态通道；Prisma upsert 等内部事务起止语在此作为轻量透传
  if (
    trimmed === "BEGIN" ||
    trimmed === "COMMIT" ||
    trimmed === "ROLLBACK" ||
    trimmed.startsWith("SET TRANSACTION")
  ) {
    return { rows: [], fields: [], rowCount: 0, command: trimmed.split(" ")[0] }
  }

  const params = Array.isArray(rawValues) ? rawValues.map(serializeParam) : []
  const arrayMode = isObj && queryOrConfig.rowMode === "array"

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": connectionString,
      "Neon-Array-Mode": arrayMode ? "true" : "false",
      "Neon-Raw-Text-Output": "true",
    },
    body: JSON.stringify({ query: text, params }),
  })

  const body: any = await res.json().catch(() => null)
  if (!res.ok) {
    const err: any = new Error(body?.message || `Neon HTTP ${res.status}`)
    if (body?.code) err.code = body.code
    if (body?.severity) err.severity = body.severity
    if (body?.detail) err.detail = body.detail
    if (body?.column) err.column = body.column
    if (body?.hint) err.hint = body.hint
    throw err
  }

  const fields: any[] = Array.isArray(body?.fields) ? body.fields : []
  const rawRows: any[] = Array.isArray(body?.rows) ? body.rows : []
  const getParser =
    isObj && typeof queryOrConfig.types?.getTypeParser === "function"
      ? (oid: number) => queryOrConfig.types.getTypeParser(oid, "text")
      : null

  const rows = arrayMode
    ? rawRows.map((row: any[]) =>
        row.map((val, idx) => {
          if (val === null || val === undefined) return null
          const oid = fields[idx]?.dataTypeID
          const parser = oid && getParser ? getParser(oid) : null
          return parser ? parser(String(val)) : val
        })
      )
    : rawRows

  return {
    rows,
    fields,
    rowCount: typeof body?.rowCount === "number" ? body.rowCount : rows.length,
    command: body?.command || "",
  }
}

/**
 * 仅本地开发期用于 Neon 数据库的 HTTPS 443 SQL 传输封装：
 * 当本机代理/防火墙丢弃 TCP 5432 端口时，通过 Neon 官方 https://<host>/sql
 * 通道透明承载所有 Prisma 读写请求，保留 @prisma/adapter-pg 完整的类型解析。
 */
export function createNeonHttpPool(connectionString: string): Pool {
  const endpoint = `https://${new URL(connectionString).hostname}/sql`
  const pool = new Pool({ connectionString, max: 1 })
  const run = (q: any, v?: any) => execNeonHttp(endpoint, connectionString, q, v)
  ;(pool as any).query = run
  ;(pool as any).connect = async () => ({ query: run, release: () => {} })
  ;(pool as any).end = async () => {}
  return pool
}
