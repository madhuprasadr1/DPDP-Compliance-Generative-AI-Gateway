import React, { useEffect, useRef } from "react";
import type { WorkspaceDocument } from "../../lib/documents";
import { cn } from "../ui/cn";

const THUMB_WIDTH = 72;

const Thumb: React.FC<{
  doc: WorkspaceDocument;
  index: number;
  active: boolean;
  count: number;
  onClick: () => void;
}> = ({ doc, index, active, count, onClick }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const page = doc.pages[index];
  const height = Math.round((page.height / page.width) * THUMB_WIDTH);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !doc.pdf) return;
    let cancelled = false;
    (async () => {
      const pdfPage = await doc.pdf!.getPage(index + 1);
      if (cancelled) return;
      const viewport = pdfPage.getViewport({ scale: (THUMB_WIDTH * 2) / page.width });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      await pdfPage.render({ canvasContext: ctx, viewport, canvas }).promise;
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [doc, index, page.width]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Go to page ${index + 1}${count ? `, ${count} sensitive regions` : ""}`}
      aria-current={active}
      className="group flex flex-col items-center gap-1 outline-none"
    >
      <span
        className={cn(
          "relative block overflow-hidden rounded-md bg-white ring-2 transition-all",
          active ? "ring-brand-600" : "ring-transparent group-hover:ring-brand-200"
        )}
        style={{ width: THUMB_WIDTH, height }}
      >
        <canvas ref={ref} className="h-full w-full" />
        {count > 0 && (
          <span className="absolute right-1 top-1 rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">
            {count}
          </span>
        )}
      </span>
      <span className={cn("text-[11px] font-medium", active ? "text-brand-700" : "text-ink-muted")}>{index + 1}</span>
    </button>
  );
};

export const PageThumbs: React.FC<{
  doc: WorkspaceDocument;
  page: number;
  onPage: (p: number) => void;
  countsByPage: number[];
}> = ({ doc, page, onPage, countsByPage }) => (
  <nav
    aria-label="Page thumbnails"
    className="flex w-24 shrink-0 flex-col items-center gap-3 overflow-y-auto border-r border-line bg-white px-2 py-3"
  >
    {doc.pages.map((_, i) => (
      <Thumb key={i} doc={doc} index={i} active={i === page} count={countsByPage[i] ?? 0} onClick={() => onPage(i)} />
    ))}
  </nav>
);
