import React from "react";
import {
  Check,
  ClipboardList,
  Loader2,
  Minus,
  ScanSearch,
  Send,
  ShieldCheck,
  Tags,
  Undo2,
  VenetianMask,
  X,
} from "lucide-react";
import type { AnalyzeResponse, ProcessResponse } from "../../types/api";
import { cn } from "../ui/cn";
import { Card } from "../ui/primitives";

type StageState = "idle" | "active" | "done" | "warn" | "blocked" | "skipped";

interface Stage {
  key: string;
  label: string;
  detail: string;
  state: StageState;
  icon: React.ReactNode;
}

function buildStages(
  analysis: AnalyzeResponse | null,
  analyzing: boolean,
  processing: boolean,
  result: ProcessResponse | null
): Stage[] {
  const scanned = !!analysis || !!result;
  const gate = result?.security_decision;
  const passed = gate === "PASS";

  const restoreState: StageState = processing
    ? "active"
    : !result
      ? "idle"
      : !passed
        ? "skipped"
        : result.restoration
          ? result.restoration.authorized
            ? "done"
            : "warn"
          : "skipped";

  return [
    {
      key: "detect",
      label: "Detect",
      icon: <ScanSearch className="h-4 w-4" />,
      state: analyzing && !scanned ? "active" : scanned ? "done" : "idle",
      detail: analysis ? `${analysis.entity_count} entities` : "Local scan",
    },
    {
      key: "classify",
      label: "Classify",
      icon: <Tags className="h-4 w-4" />,
      state: analyzing && !scanned ? "active" : scanned ? "done" : "idle",
      detail: analysis
        ? `${analysis.mandatory_entity_types.length} mandatory · ${analysis.extended_entity_types.length} extended`
        : "Tier by policy",
    },
    {
      key: "mask",
      label: "Mask",
      icon: <VenetianMask className="h-4 w-4" />,
      state: processing ? "active" : result ? "done" : "idle",
      detail: result ? `${result.placeholders.length} tokens` : "Vault tokens",
    },
    {
      key: "verify",
      label: "Verify",
      icon: <ShieldCheck className="h-4 w-4" />,
      state: processing ? "active" : !result ? "idle" : passed ? "done" : "blocked",
      detail: result ? `Gate ${result.security_decision}` : "Outbound gate",
    },
    {
      key: "forward",
      label: "Forward",
      icon: <Send className="h-4 w-4" />,
      state: processing ? "active" : !result ? "idle" : passed ? "done" : "skipped",
      detail: result ? (passed ? result.provider : "Not sent") : "External LLM",
    },
    {
      key: "restore",
      label: "Restore",
      icon: <Undo2 className="h-4 w-4" />,
      state: restoreState,
      detail: result?.restoration
        ? result.restoration.authorized
          ? `${result.restoration.restored_count} restored`
          : "Denied by role"
        : "Authorised only",
    },
    {
      key: "audit",
      label: "Audit",
      icon: <ClipboardList className="h-4 w-4" />,
      state: processing ? "active" : result ? "done" : "idle",
      detail: result ? result.request_id.slice(0, 8) : "Immutable log",
    },
  ];
}

const STATE_STYLES: Record<StageState, { ring: string; text: string; label: string }> = {
  idle: { ring: "bg-slate-100 text-ink-muted", text: "text-ink-muted", label: "Waiting" },
  active: { ring: "bg-brand-600 text-white", text: "text-brand-700", label: "Running" },
  done: { ring: "bg-emerald-500 text-white", text: "text-ink", label: "Complete" },
  warn: { ring: "bg-amber-500 text-white", text: "text-amber-800", label: "Attention" },
  blocked: { ring: "bg-rose-600 text-white", text: "text-rose-700", label: "Blocked" },
  skipped: { ring: "bg-slate-200 text-slate-500", text: "text-ink-muted", label: "Skipped" },
};

export const Pipeline: React.FC<{
  analysis: AnalyzeResponse | null;
  analyzing: boolean;
  processing: boolean;
  result: ProcessResponse | null;
}> = ({ analysis, analyzing, processing, result }) => {
  const stages = buildStages(analysis, analyzing, processing, result);

  return (
    <Card className="overflow-x-auto p-4">
      <ol className="flex min-w-[720px] items-start">
        {stages.map((s, i) => {
          const style = STATE_STYLES[s.state];
          const connectorDone = s.state === "done" || s.state === "warn";
          return (
            <li key={s.key} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 transition-colors duration-500",
                    stages[i - 1].state === "done" || stages[i - 1].state === "warn"
                      ? s.state === "blocked"
                        ? "bg-rose-300"
                        : "bg-emerald-300"
                      : "bg-slate-200"
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-300",
                  style.ring,
                  s.state === "active" && "animate-pulse-ring"
                )}
              >
                {s.state === "active" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : s.state === "done" ? (
                  <Check className="h-4 w-4" />
                ) : s.state === "blocked" ? (
                  <X className="h-4 w-4" />
                ) : s.state === "skipped" ? (
                  <Minus className="h-4 w-4" />
                ) : (
                  s.icon
                )}
              </span>
              <span className={cn("mt-2 text-xs font-semibold", style.text)}>{s.label}</span>
              <span className="mt-0.5 max-w-[110px] truncate text-[11px] text-ink-muted" title={s.detail}>
                {s.detail}
              </span>
              <span className="sr-only">{style.label}</span>
              {connectorDone && null}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
