import React, { useEffect, useMemo, useRef, useState } from "react";
import type { RenderTask } from "pdfjs-dist";
import type { WorkspaceDocument } from "../../lib/documents";
import { rotateRect, type HighlightRect } from "../../lib/highlights";
import { cn } from "../ui/cn";

export type ViewMode = "original" | "masked";

interface Props {
  doc: WorkspaceDocument;
  pageIndex: number;
  zoom: number;
  rotation: number;
  mode: ViewMode;
  rects: HighlightRect[];
  selectedId: number | null;
  hoverId: number | null;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
  scanning: boolean;
}

export const PageCanvas: React.FC<Props> = ({
  doc,
  pageIndex,
  zoom,
  rotation,
  mode,
  rects,
  selectedId,
  hoverId,
  onHover,
  onSelect,
  scanning,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [available, setAvailable] = useState(0);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const page = doc.pages[pageIndex];
  const turned = rotation % 180 !== 0;
  const baseW = turned ? page.height : page.width;
  const baseH = turned ? page.width : page.height;
  const scale = available > 0 ? Math.max(0.05, ((available - 32) / baseW) * zoom) : 0;
  const cssW = baseW * scale;
  const cssH = baseH * scale;
  const renderScale = Math.round(scale * 100) / 100;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || renderScale <= 0) return;
    let cancelled = false;
    let task: RenderTask | null = null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    setRendering(true);

    const draw = async () => {
      if (doc.kind === "pdf" && doc.pdf) {
        const pdfPage = await doc.pdf.getPage(pageIndex + 1);
        if (cancelled) return;
        const viewport = pdfPage.getViewport({
          scale: renderScale * dpr,
          rotation: (pdfPage.rotate + rotation) % 360,
        });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        task = pdfPage.render({ canvasContext: ctx, viewport, canvas });
        await task.promise;
      } else if (doc.kind === "image" && doc.image) {
        const img = doc.image;
        const w = img.naturalWidth * renderScale * dpr;
        const h = img.naturalHeight * renderScale * dpr;
        canvas.width = Math.floor(turned ? h : w);
        canvas.height = Math.floor(turned ? w : h);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.imageSmoothingQuality = "high";
        switch (rotation) {
          case 90:
            ctx.translate(canvas.width, 0);
            ctx.rotate(Math.PI / 2);
            break;
          case 180:
            ctx.translate(canvas.width, canvas.height);
            ctx.rotate(Math.PI);
            break;
          case 270:
            ctx.translate(0, canvas.height);
            ctx.rotate(-Math.PI / 2);
            break;
        }
        ctx.drawImage(img, 0, 0, w, h);
      }
      if (!cancelled) setRendering(false);
    };

    draw().catch((err: unknown) => {
      if ((err as { name?: string })?.name !== "RenderingCancelledException") console.error(err);
    });

    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageIndex, renderScale, rotation, turned]);

  const placed = useMemo(
    () =>
      rects.map((r) => ({
        ...rotateRect(r, page.width, page.height, rotation),
      })),
    [rects, page.width, page.height, rotation]
  );

  return (
    <div ref={wrapRef} className="h-full w-full overflow-auto bg-[#eef1f6] p-4">
      {scale > 0 && (
        <div className="relative mx-auto bg-white shadow-pop" style={{ width: cssW, height: cssH }}>
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-label={`${doc.name}, page ${pageIndex + 1}`} role="img" />
          {rendering && <div className="absolute inset-0 animate-pulse bg-slate-100" />}

          {placed.map((r, i) => {
            const active = r.detId === selectedId;
            const hovered = r.detId === hoverId;
            const labelSize = Math.min(Math.max(r.h * scale * 0.55, 7), 12);
            return (
              <button
                key={`${r.detId}-${i}`}
                type="button"
                onClick={() => onSelect(r.detId)}
                onMouseEnter={() => onHover(r.detId)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(r.detId)}
                onBlur={() => onHover(null)}
                aria-label={`${r.entity} ${mode === "masked" ? "redacted" : "detected"}`}
                className={cn(
                  "absolute rounded-[3px] transition-all duration-150",
                  mode === "masked"
                    ? "flex items-center justify-center overflow-hidden bg-ink font-mono font-semibold text-white"
                    : r.tier === "mandatory"
                      ? "bg-brand-500/20 ring-1 ring-brand-500/70"
                      : "bg-accent-400/20 ring-1 ring-accent-500/70",
                  active && mode === "original" && "bg-brand-500/35 ring-2 ring-brand-600 animate-pulse-ring",
                  active && mode === "masked" && "ring-2 ring-brand-500",
                  hovered && !active && "ring-2 ring-brand-500"
                )}
                style={{
                  left: r.x * scale - 1,
                  top: r.y * scale - 1,
                  width: r.w * scale + 2,
                  height: r.h * scale + 2,
                  fontSize: labelSize,
                }}
              >
                {mode === "masked" && r.w * scale > 54 && <span className="truncate px-1">[{r.entity}]</span>}
              </button>
            );
          })}

          {scanning && (
            <div
              className="pointer-events-none absolute inset-x-0 h-16 animate-scan bg-gradient-to-b from-transparent via-brand-500/25 to-transparent"
              aria-hidden="true"
            >
              <div className="absolute inset-x-0 bottom-0 h-px bg-brand-500/70" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
