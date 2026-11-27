import React, { useEffect, useState } from "react";
import useSWR from "swr";
import { BarChart3, Download, FileCheck2, Play, Search, ShieldCheck } from "lucide-react";
import { api, getStoredToken } from "../services/api";
import type { AuditDetail, EvaluationReport } from "../types/api";
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner } from "../components/ui/primitives";
import { cn } from "../components/ui/cn";

const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;

export const AuditCenter: React.FC = () => {
  const { data, isLoading, error: loadError } = useSWR("audit-center", async () => {
    const [audits, metrics] = await Promise.all([api.audits(), api.metrics()]);
    return { audits, metrics };
  });
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [detail, setDetail] = useState<AuditDetail | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const latest = data?.metrics.latest_evaluation;
    if (latest) setReport(latest.report_payload || latest);
  }, [data]);

  const runBenchmark = async () => {
    setRunning(true);
    setError(null);
    try {
      setReport(await api.runEvaluation());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Benchmark execution failed");
    } finally {
      setRunning(false);
    }
  };

  const inspect = async (id: string) => {
    setSelected(id);
    try {
      setDetail(await api.auditDetail(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load audit detail");
    }
  };

  const exportAudit = async (format: "json" | "csv") => {
    const token = getStoredToken();
    const res = await fetch(api.exportAuditUrl(format), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) {
      setError(`Export failed (${res.status})`);
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `dpdp_privacy_audit_evidence.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const audits = data?.audits ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit and benchmark"
        description="A zero-raw-PII audit trail, evidence export, and a reproducible 50-document Indian enterprise benchmark."
        actions={
          <>
            <Button size="sm" onClick={() => void exportAudit("csv")} icon={<Download className="h-3.5 w-3.5" />}>
              CSV
            </Button>
            <Button size="sm" onClick={() => void exportAudit("json")} icon={<Download className="h-3.5 w-3.5" />}>
              JSON
            </Button>
            <Button variant="primary" loading={running} onClick={() => void runBenchmark()} icon={<Play className="h-4 w-4" />}>
              {running ? "Running benchmark…" : "Run benchmark"}
            </Button>
          </>
        }
      />

      {(error || loadError) && <Alert tone="danger">{error ?? (loadError instanceof Error ? loadError.message : "Failed to load audit data")}</Alert>}

      <Card className="space-y-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <BarChart3 className="h-4 w-4 text-brand-600" />
            Benchmark {report?.dataset_version ? `· ${report.dataset_version}` : ""}
          </h2>
          {report && (
            <Badge tone={report.outbound_leakage_count === 0 ? "success" : "danger"}>
              <ShieldCheck className="h-3 w-3" /> Outbound leakage {report.outbound_leakage_count}
            </Badge>
          )}
        </div>

        {!report ? (
          <EmptyState icon={<BarChart3 className="h-5 w-5" />} title="No benchmark run yet">
            Run the benchmark to measure precision, recall, F1, leakage, reinsertion accuracy and latency.
          </EmptyState>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {[
                { l: "Precision", v: pct(report.overall_precision, 2) },
                { l: "Recall", v: pct(report.overall_recall, 2) },
                { l: "F1", v: pct(report.overall_f1, 2), accent: true },
                { l: "Reinsertion", v: pct(report.reinsertion_accuracy, 2) },
                { l: "p50 / p95", v: `${report.p50_latency_ms} / ${report.p95_latency_ms} ms` },
                { l: "Fail-closed", v: pct(report.fail_closed_pass_rate, 0) },
              ].map((m) => (
                <div key={m.l} className="rounded-xl bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-ink-muted">{m.l}</div>
                  <div className={cn("mt-1 text-lg font-semibold tabular-nums", m.accent ? "text-brand-700" : "text-ink")}>{m.v}</div>
                </div>
              ))}
            </div>
            {report.entity_metrics && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-ink-muted">
                    <tr className="border-b border-line">
                      {["Entity", "Tier", "TP", "FP", "FN", "Precision", "Recall", "F1"].map((h) => (
                        <th key={h} className="py-2 pr-3 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {Object.entries(report.entity_metrics).map(([ent, m]) => (
                      <tr key={ent}>
                        <td className="py-1.5 pr-3 font-mono font-semibold text-ink">{ent}</td>
                        <td className="py-1.5 pr-3">
                          <Badge tone={m.tier === "mandatory" ? "brand" : "neutral"}>{m.tier}</Badge>
                        </td>
                        <td className="py-1.5 pr-3 tabular-nums">{m.tp}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{m.fp}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{m.fn}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{pct(m.precision)}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{pct(m.recall)}</td>
                        <td className="py-1.5 font-semibold tabular-nums text-brand-700">{pct(m.f1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
            <FileCheck2 className="h-4 w-4 text-brand-600" /> Request audit trail
          </h2>
          {isLoading ? (
            <Spinner label="Loading audit logs…" />
          ) : audits.length === 0 ? (
            <EmptyState icon={<FileCheck2 className="h-5 w-5" />} title="No audit records yet">
              Process a document and it will be logged here without any raw PII.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-ink-muted">
                  <tr className="border-b border-line">
                    {["Request", "Purpose", "Provider", "Decision", "Status", ""].map((h, i) => (
                      <th key={i} className="py-2 pr-3 font-semibold">
                        {h || <span className="sr-only">Inspect</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {audits.map((a) => (
                    <tr key={a.request_id} className={cn("transition-colors hover:bg-slate-50", selected === a.request_id && "bg-brand-50/60")}>
                      <td className="py-2 pr-3 font-mono text-[11px] text-ink-soft">{a.request_id.slice(0, 8)}…</td>
                      <td className="py-2 pr-3 font-medium text-ink">{a.purpose}</td>
                      <td className="py-2 pr-3 uppercase text-ink-soft">{a.provider}</td>
                      <td className="py-2 pr-3">
                        <Badge tone={a.security_decision === "PASS" ? "success" : "danger"}>{a.security_decision || "N/A"}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-ink-soft">{a.status}</td>
                      <td className="py-2">
                        <button
                          type="button"
                          onClick={() => void inspect(a.request_id)}
                          className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-900"
                        >
                          <Search className="h-3 w-3" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Evidence inspector</h2>
          {!detail ? (
            <EmptyState icon={<Search className="h-5 w-5" />} title="Select a request">
              See its SHA-256 digest, outbound payload and restoration audit.
            </EmptyState>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="break-all rounded-xl bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-ink-soft">
                <div>ID {detail.request_id}</div>
                <div>Policy v{detail.policy_version}</div>
                <div>SHA-256 {detail.outbound_audit?.sanitized_payload_hash || "N/A"}</div>
              </div>
              {detail.outbound_audit && (
                <div>
                  <div className="mb-1 font-semibold text-ink-soft">Verified outbound payload</div>
                  <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl bg-ink p-3 font-mono text-[11px] text-emerald-300">
                    {detail.outbound_audit.sanitized_payload_text}
                  </pre>
                </div>
              )}
              {detail.response_audit && (
                <div className="space-y-1 rounded-xl border border-line p-3">
                  <div className="font-semibold text-ink">Response integrity</div>
                  <div className="text-ink-soft">Restoration: {detail.response_audit.restoration_status}</div>
                  <div className="text-ink-soft">Restored: {detail.response_audit.restored_count}</div>
                  <div className="text-ink-soft">Unknown tokens: {detail.response_audit.unknown_placeholders.length}</div>
                  <div className="text-ink-soft">New PII flagged: {detail.response_audit.newly_generated_pii_count}</div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
