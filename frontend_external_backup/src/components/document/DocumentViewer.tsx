import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  EyeOff,
  RotateCw,
  ScanLine,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { WorkspaceDocument } from "../../lib/documents";
import { computeHighlights } from "../../lib/highlights";
import type { AnalyzeResponse } from "../../types/api";
import { Badge, IconButton, Segmented } from "../ui/primitives";
import { PageCanvas, type ViewMode } from "./PageCanvas";
import { PageThumbs } from "./PageThumbs";
import { TextPaper } from "./TextPaper";

type ViewChoice = "original" | "masked" | "split";

interface Props {
  doc: WorkspaceDocument;
  analysis: AnalyzeResponse | null;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  scanning: boolean;
  gatewayVerified: boolean;
}

const ZOOM_STEPS = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5];

export const DocumentViewer: React.FC<Props> = ({ doc, analysis, selectedId, onSelect, scanning, gatewayVerified }) => {
  const [page, setPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [view, setView] = useState<ViewChoice>("original");
  const [hoverId, setHoverId] = useState<number | null>(null);

  const detections = analysis?.detections ?? [];
  const allRects = useMemo(() => computeHighlights(doc.tokens, detections), [doc.tokens, detections]);
  const pageRects = useMemo(() => allRects.filter((r) => r.page === page), [allRects, page]);
  const countsByPage = useMemo(() => {
    const counts = new Array<number>(doc.pages.length).fill(0);
    const seen = new Set<string>();
    for (const r of allRects) {
      const key = `${r.page}-${r.detId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      counts[r.page] = (counts[r.page] ?? 0) + 1;
    }
    return counts;
  }, [allRects, doc.pages.length]);

  useEffect(() => {
    if (selectedId === null) return;
    const target = allRects.find((r) => r.detId === selectedId);
    if (target && target.page !== page) setPage(target.page);
    // Only jump when the selection changes, not when the user pages manually.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const stepZoom = (dir: 1 | -1) => {
    const idx = ZOOM_STEPS.findIndex((z) => z >= zoom - 0.001);
    const next = Math.min(Math.max((idx === -1 ? ZOOM_STEPS.length - 1 : idx) + dir, 0), ZOOM_STEPS.length - 1);
    setZoom(ZOOM_STEPS[next]);
  };

  const hasPages = doc.kind !== "text";
  const maskedLabel = gatewayVerified ? "Gateway-verified masking" : "Local redaction preview";

  const renderPane = (mode: ViewMode, paneId: string) =>
    hasPages ? (
      <PageCanvas
        doc={doc}
        pageIndex={page}
        zoom={zoom}
        rotation={rotation}
        mode={mode}
        rects={pageRects}
        selectedId={selectedId}
        hoverId={hoverId}
        onHover={setHoverId}
        onSelect={onSelect}
        scanning={scanning && mode === "original"}
      />
    ) : (
      <TextPaper
        text={doc.text}
        detections={detections}
        mode={mode}
        selectedId={selectedId}
        hoverId={hoverId}
        onHover={setHoverId}
        onSelect={onSelect}
        scanning={scanning && mode === "original"}
        paneId={paneId}
      />
    );

  return (
    <div className="flex h-[640px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <Segmented<ViewChoice>
          label="Document view"
          value={view}
          onChange={setView}
          options={[
            { value: "original", label: "Original", icon: <Eye className="h-3.5 w-3.5" /> },
            { value: "masked", label: "Masked", icon: <EyeOff className="h-3.5 w-3.5" /> },
            { value: "split", label: "Compare", icon: <Columns2 className="h-3.5 w-3.5" /> },
          ]}
        />

        {hasPages && (
          <div className="flex items-center gap-1">
            <IconButton label="Previous page" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              <ChevronLeft className="h-4 w-4" />
            </IconButton>
            <span className="min-w-[76px] text-center text-xs font-medium tabular-nums text-ink-soft">
              Page {page + 1} / {doc.pages.length}
            </span>
            <IconButton
              label="Next page"
              disabled={page >= doc.pages.length - 1}
              onClick={() => setPage((p) => Math.min(doc.pages.length - 1, p + 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </IconButton>
            <span className="mx-1 h-5 w-px bg-line" />
            <IconButton label="Zoom out" onClick={() => stepZoom(-1)} disabled={zoom <= ZOOM_STEPS[0]}>
              <ZoomOut className="h-4 w-4" />
            </IconButton>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="min-w-[48px] rounded-md px-1 text-center text-xs font-medium tabular-nums text-ink-soft hover:bg-slate-100"
              aria-label="Reset zoom to fit width"
            >
              {Math.round(zoom * 100)}%
            </button>
            <IconButton label="Zoom in" onClick={() => stepZoom(1)} disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}>
              <ZoomIn className="h-4 w-4" />
            </IconButton>
            <IconButton label="Rotate clockwise" onClick={() => setRotation((r) => (r + 90) % 360)}>
              <RotateCw className="h-4 w-4" />
            </IconButton>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        {hasPages && doc.pages.length > 1 && doc.kind === "pdf" && (
          <PageThumbs doc={doc} page={page} onPage={setPage} countsByPage={countsByPage} />
        )}

        <div className="flex min-w-0 flex-1 flex-col md:flex-row">
          {(view === "original" || view === "split") && (
            <div className="relative min-h-0 min-w-0 flex-1">
              {view === "split" && (
                <span className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-card">
                  Original · local only
                </span>
              )}
              {renderPane("original", "orig")}
            </div>
          )}
          {view === "split" && <div className="h-px w-full bg-line md:h-auto md:w-px" />}
          {(view === "masked" || view === "split") && (
            <div className="relative min-h-0 min-w-0 flex-1">
              <span className="absolute left-3 top-3 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-card">
                {maskedLabel}
              </span>
              {renderPane("masked", "mask")}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-slate-50/70 px-4 py-2 text-[11px] text-ink-soft">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand-500/40 ring-1 ring-brand-500" /> Mandatory
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent-400/40 ring-1 ring-accent-500" /> Extended
          </span>
        </div>
        {scanning ? (
          <Badge tone="brand">
            <ScanLine className="h-3 w-3" /> Scanning locally…
          </Badge>
        ) : analysis ? (
          <span>
            {analysis.entity_count} sensitive {analysis.entity_count === 1 ? "entity" : "entities"} found in{" "}
            {analysis.processing_ms} ms
          </span>
        ) : (
          <span>Run detection to highlight sensitive regions</span>
        )}
      </div>
    </div>
  );
};
