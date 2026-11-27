import React from "react";
import { AlertCircle, FileText, Image as ImageIcon, Loader2, ShieldCheck, ShieldAlert, X } from "lucide-react";
import type { WorkItem } from "../../hooks/useWorkspaceItems";
import { cn, formatBytes } from "../ui/cn";

export const DocumentTray: React.FC<{
  items: WorkItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
}> = ({ items, activeId, onSelect, onRemove }) => (
  <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Documents in this session">
    {items.map((item) => {
      const active = item.id === activeId;
      const imageUrl = item.doc?.imageUrl;
      return (
        <li key={item.id} className="shrink-0">
          <div
            className={cn(
              "group relative flex w-60 items-center gap-3 rounded-xl border bg-white p-2 pr-8 transition-all",
              active ? "border-brand-400 shadow-card ring-2 ring-brand-500/20" : "border-line hover:border-slate-300"
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={active}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-ink-muted">
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                ) : item.kind === "image" ? (
                  <ImageIcon className="h-5 w-5" />
                ) : (
                  <FileText className="h-5 w-5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ink">{item.name}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                  {item.status === "extracting" ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin text-brand-600" />
                      <span className="truncate">{Math.round(item.progress.fraction * 100)}% · {item.progress.label}</span>
                    </>
                  ) : item.status === "error" ? (
                    <>
                      <AlertCircle className="h-3 w-3 text-rose-600" />
                      <span className="text-rose-600">Could not read</span>
                    </>
                  ) : item.result ? (
                    item.result.security_decision === "PASS" ? (
                      <>
                        <ShieldCheck className="h-3 w-3 text-emerald-600" />
                        <span>Processed</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3 w-3 text-rose-600" />
                        <span>Blocked</span>
                      </>
                    )
                  ) : item.analysis ? (
                    <span>
                      {item.analysis.entity_count} entities · {formatBytes(item.size)}
                    </span>
                  ) : (
                    <span>{formatBytes(item.size)}</span>
                  )}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              className="absolute right-1.5 top-1.5 rounded-md p-1 text-ink-muted opacity-60 transition hover:bg-slate-100 hover:text-ink hover:opacity-100 group-hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            {item.status === "extracting" && (
              <span
                className="absolute inset-x-2 bottom-0 h-0.5 overflow-hidden rounded-full bg-slate-100"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full bg-brand-500 transition-all duration-300"
                  style={{ width: `${item.progress.fraction * 100}%` }}
                />
              </span>
            )}
          </div>
        </li>
      );
    })}
  </ul>
);
