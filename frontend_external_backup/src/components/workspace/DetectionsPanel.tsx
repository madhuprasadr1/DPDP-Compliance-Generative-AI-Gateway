import React, { useMemo, useState } from "react";
import { Eye, EyeOff, Fingerprint, Loader2, RefreshCw } from "lucide-react";
import type { AnalyzeResponse } from "../../types/api";
import { Badge, Button, EmptyState } from "../ui/primitives";
import { cn, maskValue } from "../ui/cn";

type TierFilter = "all" | "mandatory" | "extended";

export const DetectionsPanel: React.FC<{
  analysis: AnalyzeResponse | null;
  analyzing: boolean;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onRescan: () => void;
}> = ({ analysis, analyzing, selectedId, onSelect, onRescan }) => {
  const [filter, setFilter] = useState<TierFilter>("all");
  const [reveal, setReveal] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, Array<{ id: number; det: AnalyzeResponse["detections"][number] }>>();
    (analysis?.detections ?? []).forEach((det, id) => {
      if (filter !== "all" && det.category_tier !== filter) return;
      const list = map.get(det.entity_type) ?? [];
      list.push({ id, det });
      map.set(det.entity_type, list);
    });
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [analysis, filter]);

  if (analyzing && !analysis) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-14 text-sm text-ink-soft" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
        Scanning the document locally…
      </div>
    );
  }

  if (!analysis) {
    return (
      <EmptyState icon={<Fingerprint className="h-5 w-5" />} title="No scan yet">
        Detections appear here as soon as a document has been read.
      </EmptyState>
    );
  }

  const mandatory = analysis.detections.filter((d) => d.category_tier === "mandatory").length;
  const extended = analysis.detections.length - mandatory;

  return (
    <div className="flex min-h-0 flex-col">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Total", value: analysis.entity_count },
          { label: "Mandatory", value: mandatory },
          { label: "Extended", value: extended },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-50 px-3 py-2">
            <div className="text-lg font-semibold tabular-nums text-ink">{s.value}</div>
            <div className="text-[11px] font-medium text-ink-muted">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1" role="group" aria-label="Filter by tier">
          {(["all", "mandatory", "extended"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors",
                filter === f ? "bg-ink text-white" : "bg-slate-100 text-ink-soft hover:bg-slate-200"
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setReveal((r) => !r)} icon={reveal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}>
            {reveal ? "Hide values" : "Reveal values"}
          </Button>
          <Button size="sm" variant="ghost" onClick={onRescan} loading={analyzing} icon={<RefreshCw className="h-3.5 w-3.5" />}>
            Rescan
          </Button>
        </div>
      </div>

      <div className="mt-3 max-h-[360px] space-y-3 overflow-y-auto pr-1">
        {grouped.length === 0 && (
          <EmptyState icon={<Fingerprint className="h-5 w-5" />} title="Nothing in this tier">
            Try a different filter.
          </EmptyState>
        )}
        {grouped.map(([entity, list]) => (
          <section key={entity} aria-label={entity}>
            <div className="mb-1 flex items-center justify-between px-1">
              <h4 className="font-mono text-[11px] font-bold tracking-wide text-ink">{entity}</h4>
              <span className="text-[11px] tabular-nums text-ink-muted">{list.length}</span>
            </div>
            <ul className="space-y-1">
              {list.map(({ id, det }) => {
                const active = id === selectedId;
                const raw = det.matched_text ?? "";
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelect(active ? null : id)}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-all",
                        active
                          ? "border-brand-300 bg-brand-50 shadow-sm"
                          : "border-transparent bg-slate-50 hover:border-line hover:bg-white"
                      )}
                    >
                      <span
                        className={cn(
                          "h-6 w-1 shrink-0 rounded-full",
                          det.category_tier === "mandatory" ? "bg-brand-500" : "bg-accent-400"
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-xs text-ink">
                          {raw ? (reveal ? raw : maskValue(raw)) : `chars ${det.start}–${det.end}`}
                        </span>
                        <span className="block truncate text-[11px] text-ink-muted">{det.recognizer}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <Badge tone={det.category_tier === "mandatory" ? "brand" : "accent"}>{det.category_tier}</Badge>
                        <span className="flex items-center gap-1.5">
                          <span className="h-1 w-10 overflow-hidden rounded-full bg-slate-200">
                            <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${det.confidence * 100}%` }} />
                          </span>
                          <span className="text-[10px] font-semibold tabular-nums text-ink-soft">
                            {Math.round(det.confidence * 100)}%
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};
