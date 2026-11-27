import React, { useEffect, useMemo } from "react";
import type { DetectedEntity } from "../../types/api";
import { cn } from "../ui/cn";
import type { ViewMode } from "./PageCanvas";

interface Props {
  text: string;
  detections: DetectedEntity[];
  mode: ViewMode;
  selectedId: number | null;
  hoverId: number | null;
  onHover: (id: number | null) => void;
  onSelect: (id: number) => void;
  scanning: boolean;
  paneId: string;
}

type Segment = { kind: "text"; value: string } | { kind: "pii"; value: string; id: number; det: DetectedEntity };

export const TextPaper: React.FC<Props> = ({
  text,
  detections,
  mode,
  selectedId,
  hoverId,
  onHover,
  onSelect,
  scanning,
  paneId,
}) => {
  const segments = useMemo<Segment[]>(() => {
    const ordered = detections
      .map((det, id) => ({ det, id }))
      .sort((a, b) => a.det.start - b.det.start || b.det.end - a.det.end);
    const out: Segment[] = [];
    let cursor = 0;
    for (const { det, id } of ordered) {
      if (det.start < cursor || det.end > text.length) continue;
      if (det.start > cursor) out.push({ kind: "text", value: text.slice(cursor, det.start) });
      out.push({ kind: "pii", value: text.slice(det.start, det.end), id, det });
      cursor = det.end;
    }
    if (cursor < text.length) out.push({ kind: "text", value: text.slice(cursor) });
    return out;
  }, [text, detections]);

  useEffect(() => {
    if (selectedId === null) return;
    document.getElementById(`${paneId}-det-${selectedId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selectedId, paneId]);

  return (
    <div className="relative h-full w-full overflow-auto bg-[#eef1f6] p-4">
      <div className="relative mx-auto min-h-full max-w-3xl overflow-hidden bg-white p-8 shadow-pop">
        <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-7 text-ink">
          {segments.map((s, i) => {
            if (s.kind === "text") return <React.Fragment key={i}>{s.value}</React.Fragment>;
            const active = s.id === selectedId;
            const hovered = s.id === hoverId;
            return (
              <button
                key={i}
                id={`${paneId}-det-${s.id}`}
                type="button"
                onClick={() => onSelect(s.id)}
                onMouseEnter={() => onHover(s.id)}
                onMouseLeave={() => onHover(null)}
                className={cn(
                  "mx-px rounded px-1 py-0.5 font-mono transition-all",
                  mode === "masked"
                    ? "bg-ink text-[11px] font-semibold text-white"
                    : s.det.category_tier === "mandatory"
                      ? "bg-brand-100 text-brand-900 ring-1 ring-brand-300"
                      : "bg-accent-100 text-accent-700 ring-1 ring-accent-200",
                  (active || hovered) && "ring-2 ring-brand-600",
                  active && "animate-pulse-ring"
                )}
              >
                {mode === "masked" ? `[${s.det.entity_type}]` : s.value}
              </button>
            );
          })}
        </pre>
        {scanning && (
          <div
            className="pointer-events-none absolute inset-x-0 h-16 animate-scan bg-gradient-to-b from-transparent via-brand-500/25 to-transparent"
            aria-hidden="true"
          >
            <div className="absolute inset-x-0 bottom-0 h-px bg-brand-500/70" />
          </div>
        )}
      </div>
    </div>
  );
};
