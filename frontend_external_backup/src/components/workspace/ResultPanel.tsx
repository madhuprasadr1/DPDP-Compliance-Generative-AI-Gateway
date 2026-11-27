import React, { useState } from "react";
import { CheckCircle2, Clock, Copy, Lock, ShieldAlert, ShieldCheck, Sparkles, Check } from "lucide-react";
import type { ProcessResponse } from "../../types/api";
import { Alert, Badge, Button, Card, Segmented } from "../ui/primitives";

type Tab = "payload" | "response" | "verify";

const CopyButton: React.FC<{ value: string }> = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant="ghost"
      icon={copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? "Copied" : "Copy"}
    </Button>
  );
};

export const ResultPanel: React.FC<{ result: ProcessResponse; originalText: string }> = ({ result, originalText }) => {
  const [tab, setTab] = useState<Tab>("payload");
  const [showRaw, setShowRaw] = useState(false);
  const passed = result.security_decision === "PASS";

  return (
    <Card className="animate-fade-up overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${passed ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}
          >
            {passed ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">Gateway result</h3>
            <p className="font-mono text-[11px] text-ink-muted">{result.request_id}</p>
          </div>
          <Badge tone={passed ? "success" : "danger"}>Gate {result.security_decision}</Badge>
        </div>
        <Segmented<Tab>
          label="Result sections"
          value={tab}
          onChange={setTab}
          options={[
            { value: "payload", label: "Sanitized payload", icon: <Lock className="h-3.5 w-3.5" /> },
            { value: "response", label: "Response", icon: <Sparkles className="h-3.5 w-3.5" /> },
            { value: "verify", label: "Verification", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
          ]}
        />
      </div>

      <div className="p-5">
        {tab === "payload" && (
          <div className="space-y-4">
            <Alert tone={passed ? "success" : "danger"} title={`Outbound security decision: ${result.security_decision}`}>
              {result.security_reason}
            </Alert>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-soft">Original · stays on your side</span>
                </div>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-slate-50 p-4 font-mono text-xs leading-relaxed text-ink-soft">
                  {originalText}
                </pre>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-soft">
                    Sent to {result.provider.toUpperCase()} ({result.model})
                  </span>
                  <CopyButton value={result.sanitized_outbound_payload} />
                </div>
                <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-ink p-4 font-mono text-xs leading-relaxed text-emerald-300">
                  {result.sanitized_outbound_payload}
                </pre>
                <p className="mt-1.5 font-mono text-[10px] text-ink-muted">SHA-256 {result.outbound_payload_sha256}</p>
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-ink-soft">
                Vault tokens · {result.placeholders.length} unique, originals held encrypted
              </div>
              <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                {result.placeholders.map((p) => (
                  <span
                    key={p.placeholder}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 font-mono text-[11px] font-semibold text-brand-800"
                  >
                    {p.placeholder}
                    <span className="text-[10px] font-medium text-brand-500">×{p.occurrence_count}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "response" &&
          (!passed ? (
            <div className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
              <ShieldAlert className="h-10 w-10 text-rose-600" />
              <h4 className="mt-3 text-sm font-semibold text-rose-900">External LLM call blocked (fail-closed)</h4>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-rose-800">{result.security_reason}</p>
              <p className="mt-2 text-[11px] font-medium text-rose-600">
                No network request was made to {result.provider.toUpperCase()}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Segmented<"restored" | "raw">
                  label="Response version"
                  value={showRaw ? "raw" : "restored"}
                  onChange={(v) => setShowRaw(v === "raw")}
                  options={[
                    { value: "restored", label: "Restored" },
                    { value: "raw", label: "Raw from LLM" },
                  ]}
                />
                <CopyButton value={(showRaw ? result.raw_llm_response : result.final_response) ?? ""} />
              </div>
              <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-line bg-slate-50 p-4 text-sm leading-relaxed text-ink">
                {(showRaw ? result.raw_llm_response : result.final_response) || "No response content."}
              </div>
            </div>
          ))}

        {tab === "verify" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Local processing", value: result.local_processing_ms },
                { label: "LLM latency", value: result.llm_latency_ms },
                { label: "Total", value: result.total_latency_ms },
              ].map((l) => (
                <div key={l.label} className="rounded-xl bg-slate-50 px-4 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                    <Clock className="h-3.5 w-3.5" />
                    {l.label}
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums text-ink">{l.value} ms</div>
                </div>
              ))}
            </div>
            {result.restoration ? (
              <div className="grid gap-2 rounded-xl border border-line p-4 text-xs sm:grid-cols-2">
                <Row k="Restoration status" v={result.restoration.restoration_status} />
                <Row k="Authorization" v={result.restoration.authorized ? "Granted" : "Denied (RBAC)"} />
                <Row k="Tokens restored" v={String(result.restoration.restored_count)} />
                <Row k="Missing tokens" v={String(result.restoration.missing_placeholders.length)} />
                <Row k="Forged / unknown" v={String(result.restoration.unknown_or_forged_placeholders.length)} />
                <Row k="New PII from LLM" v={String(result.restoration.newly_generated_pii_count)} />
              </div>
            ) : (
              <p className="text-xs text-ink-muted">Restoration was not requested or the call was blocked.</p>
            )}
            <div className="grid gap-2 rounded-xl border border-line p-4 text-xs sm:grid-cols-2">
              <Row k="Policy version" v={`v${result.policy_version}`} />
              <Row k="Document category" v={result.document_category} />
              <Row k="Purpose" v={result.purpose} />
              {result.mapping_expires_at && <Row k="Vault mapping expires" v={new Date(result.mapping_expires_at).toLocaleString()} />}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

const Row: React.FC<{ k: string; v: string }> = ({ k, v }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-ink-muted">{k}</span>
    <span className="truncate font-semibold text-ink">{v}</span>
  </div>
);
