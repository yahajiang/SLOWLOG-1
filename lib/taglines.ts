/**
 * 品牌格言池与写作台随机语录：
 * 页脚 / 欢迎幕 / 加载页 / 404 / 错误页 / 写作台概览与登录页共用。
 * 客户端挂载与路由切换时随机抽取，支持避重（exclude）与点击换一句。
 */

export type Lang = "zh" | "en"

export const ZH_TAGLINES = [
  "慢下来，写点值得读的东西。",
  "纸上有字，心里有空。",
  "不赶路，只赶得上自己。",
  "把注意力还给阅读。",
  "一页慢慢读，胜过十篇匆匆过。",
  "好的句子，值得停下来。",
  "安静写，认真读。",
  "时间给值得的人和文。",
  "留白不是空无，而是呼吸的余地。",
  "把喧嚣留在门外，把时间还给字句。",
  "慢一点，思想才来得及沉淀。",
  "每一次停顿，都是与自己的重逢。",
  "好文章像一盏台灯，只照亮眼前这一页。",
  "少一点即时反馈，多一点长久回响。",
  "文字是给未来的自己寄出的慢信。",
  "不追逐热潮，只记录经得起回看的事。",
  "写给深夜仍愿意细读的人。",
  "在快世界里，保留一方慢纸面。",
  "让每段文字，都有落笔的分量。",
  "心定下来，字才会自己走过来。",
] as const

export const EN_TAGLINES = [
  "Slow down, write something worth reading.",
  "Ink on paper. Room in the mind.",
  "No rush — only what stays with you.",
  "Give your attention back to reading.",
  "One page slowly beats ten skimmed.",
  "Good sentences deserve a pause.",
  "Write quietly. Read with care.",
  "Time for people and prose that matter.",
  "Negative space is where thought breathes.",
  "Leave the noise outside; return time to the page.",
  "Move slowly enough for ideas to settle.",
  "Every pause is a quiet meeting with yourself.",
  "Good prose is a desk lamp for a single page.",
  "Less instant reaction, more lasting resonance.",
  "Writing is a slow letter sent to a future self.",
  "Not chasing trends — only what endures rereading.",
  "Written for those who still read unhurriedly.",
  "A calm sheet of paper inside a hurried web.",
  "Let every paragraph earn its ink.",
  "When the mind stills, the right words arrive.",
] as const

export const ZH_STUDIO_MOTTOS = [
  "安静落笔，把今天的一个念头写透。",
  "少即是多，留白亦是表达。",
  "慢慢打磨，好句子不怕等。",
  "写给未来的自己，也写给同频的读者。",
  "先写下来，再把多余的词轻轻拿走。",
  "一盏灯，一张纸，一段不被打断的时间。",
  "克制装饰，让内容本身发光。",
  "把复杂的思考，整理成清澈的段落。",
  "每一次修订，都是对读者的温柔。",
  "保持专注，慢慢进化。",
] as const

export const EN_STUDIO_MOTTOS = [
  "Write quietly — see one clear thought through today.",
  "Less is more; whitespace speaks too.",
  "Take your time; good sentences never rush.",
  "Written for a future self and attentive readers.",
  "Put it on the page first, then trim the noise.",
  "One lamp, one page, one uninterrupted hour.",
  "Restrain the chrome so the craft can breathe.",
  "Turn tangled ideas into clear paragraphs.",
  "Every quiet revision is kindness to the reader.",
  "Stay focused. Evolve slowly.",
] as const

function pickFrom(pool: readonly string[], exclude?: string): string {
  const candidates = exclude && pool.length > 1 ? pool.filter((s) => s !== exclude) : pool
  const i = Math.floor(Math.random() * candidates.length)
  return candidates[i] ?? pool[0] ?? ""
}

/** 抽取一条前台品牌格言；若传入后台自定义文案，则并入候选池一并参与随机 */
export function pickTagline(lang: Lang | string, exclude?: string, extra?: string | null): string {
  const base: string[] = lang === "en" ? [...EN_TAGLINES] : [...ZH_TAGLINES]
  const trimmed = extra?.trim()
  if (trimmed && !base.includes(trimmed)) base.push(trimmed)
  return pickFrom(base, exclude)
}

/** 抽取一条写作台 / 后台静谧短语 */
export function pickStudioMotto(lang: Lang | string, exclude?: string): string {
  const pool = lang === "en" ? EN_STUDIO_MOTTOS : ZH_STUDIO_MOTTOS
  return pickFrom(pool, exclude)
}
