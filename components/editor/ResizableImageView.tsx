"use client"
import { NodeViewWrapper } from "@tiptap/react"
import React, { useRef, useState, useCallback, useEffect } from "react"
import { useLang } from "@/lib/lang-context"

export function ResizableImageView({ node, updateAttributes, selected }: any) {
  const { lang } = useLang()
  const zh = lang === "zh"
  const { src, alt, title, width } = node.attrs
  const [resizing, setResizing] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const startRef = useRef({ x: 0, w: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const cleanupResizeRef = useRef<(() => void) | null>(null)

  useEffect(() => () => cleanupResizeRef.current?.(), [])

  const handleResize = useCallback((e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const img = imgRef.current
    const container = containerRef.current
    if (!img || !container) return

    // 获取编辑器内容区的实际宽度作为最大宽度
    const editorEl = container.closest(".ProseMirror") || container.closest(".flex-1")
    const maxW = editorEl ? editorEl.clientWidth - 32 : 600 // 减去 padding

    startRef.current = { x: e.clientX, w: img.getBoundingClientRect().width }
    setResizing(true)

    // P3-10：maxW 加下限。容器尚未测量完成时 maxW 可能为 0，
    // 此时 newW/maxW 会算出 Infinity，写入 "Infinity%" 这类非法宽度。
    const safeMaxW = Math.max(1, maxW)
    const onMove = (ev: PointerEvent) => {
      ev.preventDefault()
      const delta = ev.clientX - startRef.current.x
      const newW = Math.max(80, Math.min(safeMaxW, startRef.current.w + delta))
      // 用像素直接计算百分比，更跟手
      const percent = (newW / safeMaxW) * 100
      updateAttributes({ width: `${Math.round(percent)}%` })
    }
    const onUp = () => {
      setResizing(false)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      cleanupResizeRef.current = null
    }
    cleanupResizeRef.current?.()
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    cleanupResizeRef.current = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }
  }, [updateAttributes])

  // 阻止图片点击时的默认拖拽行为
  useEffect(() => {
    const img = imgRef.current
    if (!img) return
    const prevent = (e: Event) => e.preventDefault()
    img.addEventListener("dragstart", prevent)
    return () => img.removeEventListener("dragstart", prevent)
  }, [])

  return (
    <NodeViewWrapper className="my-6" data-drag-handle="false">
      <div
        ref={containerRef}
        className={`group relative rounded-none border-2 transition-all ${selected ? "border-[var(--dash-info)]" : "border-transparent hover:border-[var(--yh-border)]"}`}
        style={{ width: width || "100%", maxWidth: "100%", userSelect: "none" }}
      >
        {/* 图片顶部工具条 */}
        <div className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-center gap-1 p-1.5 transition-opacity rounded-none ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`} style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)" }}>
          {["25%", "50%", "75%", "100%"].map((w) => (
            <button
              key={w}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); updateAttributes({ width: w }) }}
              className={`px-2.5 py-0.5 text-[11px] rounded-none border transition-colors font-medium min-h-[36px] inline-flex items-center ${width === w ? "bg-[var(--dash-text)] text-[var(--dash-bg)] border-[var(--dash-text)]" : "bg-[var(--dash-card)]/80 border-[var(--dash-border)] text-[var(--dash-text)] hover:bg-[var(--dash-card)]"}`}
            >
              {w}
            </button>
          ))}
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); updateAttributes({ width: null }) }}
            className="px-2 py-0.5 text-[11px] rounded-none border bg-[var(--dash-card)]/80 border-[var(--dash-border)] text-[var(--dash-text)] hover:bg-[var(--dash-card)] min-h-[36px] inline-flex items-center"
          >
            {zh ? "自适应" : "Auto"}
          </button>
        </div>

        {/* 说明：这里必须用原生 <img> 而非 next/image —— 需要 ref 实测尺寸与原始 src
            （编辑器内的自适应预览）。本仓未装 eslint-config-next，无需 disable
            @next/next/no-img-element；若日后接入该配置，请在此恢复对应 disable 注释。 */}
        <img
          ref={imgRef}
          src={src}
          alt={alt || ""}
          title={title || ""}
          className="w-full h-auto block rounded-none"
          draggable={false}
        />

        {/* 宽度标签 */}
        <div className={`absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[10px] rounded-none whitespace-nowrap transition-opacity ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
          {width || (zh ? "自适应" : "Auto")}
        </div>

        {/* 右下角拖拽手柄 */}
        <div
          onPointerDown={(e) => { e.stopPropagation(); handleResize(e) }}
          className={`absolute -right-2 -bottom-2 w-8 h-8 bg-[var(--dash-card)] border-2 border-[var(--dash-info)] rounded-none shadow-[var(--shadow-card)] cursor-nwse-resize flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-30 ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
        >
          <div className="w-3 h-3 border-r-2 border-b-2 border-[var(--dash-info)]" />
        </div>

        {/* 拖拽中指示 */}
        {resizing && (
          <div className="absolute inset-0 rounded-none pointer-events-none" style={{ border: "2px dashed var(--dash-info)" }} />
        )}
      </div>
    </NodeViewWrapper>
  )
}