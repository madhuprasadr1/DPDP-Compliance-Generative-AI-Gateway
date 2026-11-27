import React from "react";
import useSWR from "swr";
import { Activity, AlertTriangle, CheckCircle2, Cpu, Lock, RefreshCw, ScanLine, ShieldAlert, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { Alert, Badge, Button, Card, EmptyState, PageHeader, Spinner, StatCard } from "../components/ui/primitives";
import { Donut } from "../components/ui/charts";

const fetchAll = async () => {
  const [metrics, providers, audits, events, health] = await Promise.all([
    api.metrics(),
    api.providers(),
    api.audits(),
    api.securityEvents(),
    api.health(),
  ]);
  return { metrics, providers, audits, events, health };
};

export const CommandCenter: React.FC<{ onNavigateProcessing: () => void }> = ({ onNavigateProcessing }) => {
  const { data, error, isLoading, isValidating, mutate } = useSWR("command-center", fetchAll);

  if (isLoading && !data) return <Spinner label="Loading command center…" />;

  const metrics = data?.metrics;
  const entities = Object.entries(metrics?.entity_breakdown ?? {}).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Command center"
        description="Live telemetry across local detection, encrypted vaulting and outbound enforcement."
        actions={
          <>
            <Button onClick={() => void mutate()} loading={isValidating} icon={<RefreshCw className="h-4 w-4" />}>
              Refresh
            </Button>
            <Button variant="primary" onClick={onNavigateProcessing} icon={<ScanLine className="h-4 w-4" />}>
              Scan a document
            </Button>
          </>
        }
      />

      {error && <Alert tone="danger">{error instanceof Error ? error.message : "Failed to load command center"}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="AI requests"
          value={metrics?.total_requests ?? 0}
          hint={`Avg local overhead ${metrics?.avg_local_processing_ms ?? 0} ms`}
          icon={<Activity className="h-4.5 w-4.5" />}
          delay={0}
        />
        <StatCard
          label="Protected"
          value={metrics?.protected_requests ?? 0}
          hint="Passed the outbound gate"
          tone="success"
          icon={<ShieldCheck className="h-4.5 w-4.5" />}
          delay={60}
        />
        <StatCard
          label="Blocked"
          value={metrics?.blocked_requests ?? 0}
          hint="Stopped fail-closed"
          tone="danger"
          icon={<ShieldAlert className="h-4.5 w-4.5" />}
          delay={120}
        />
        <StatCard
          label="Entities masked"
          value={metrics?.total_entities_detected ?? 0}
          hint={`${metrics?.security_events_count ?? 0} security events`}
          tone="accent"
          icon={<Lock className="h-4.5 w-4.5" />}
          delay={180}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
            <Cpu className="h-4 w-4 text-brand-600" /> Gateway and providers
          </h2>
          <div className="space-y-2">
            {data?.health &&
              Object.entries(data.health.components).map(([name, state]) => (
                <div key={name} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[13px]">
                  <span className="font-medium capitalize text-ink">{name.replace(/_/g, " ")}</span>
                  <Badge tone={state === "up" ? "success" : "danger"}>
                    {state === "up" ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {state}
                  </Badge>
                </div>
              ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-line pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">External LLM adapters</div>
            {data?.providers.map((p) => (
              <div key={p.name} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                <div>
                  <div className="text-[13px] font-semibold uppercase text-ink">{p.name}</div>
                  <div className="text-[11px] text-ink-muted">{p.default_model}</div>
                </div>
                <Badge tone={p.status === "ready" ? "success" : "warning"}>{p.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Sensitive entities detected</h2>
            <span className="text-xs text-ink-muted">Counts only. No raw PII is stored.</span>
          </div>
          {entities.length === 0 ? (
            <EmptyState icon={<ScanLine className="h-5 w-5" />} title="Nothing processed yet">
              Run a document through the workspace to see live entity telemetry.
            </EmptyState>
          ) : (
            <div className="grid items-center gap-6 md:grid-cols-[220px_1fr]">
              <Donut data={entities.slice(0, 6)} centerLabel="entities" />
              <ul className="space-y-2.5">
                {entities.slice(0, 8).map(([name, count]) => (
                  <li key={name}>
                    <div className="mb-1 flex justify-between text-xs font-medium text-ink">
                      <span className="font-mono">{name}</span>
                      <span className="tabular-nums text-ink-soft">{count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${Math.max(6, (count / entities[0][1]) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Recent gateway requests</h2>
          {!data?.audits.length ? (
            <EmptyState icon={<Activity className="h-5 w-5" />} title="No requests yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-ink-muted">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-semibold">Purpose</th>
                    <th className="py-2 pr-3 font-semibold">Provider</th>
                    <th className="py-2 pr-3 font-semibold">Entities</th>
                    <th className="py-2 font-semibold">Gate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.audits.slice(0, 8).map((a) => (
                    <tr key={a.request_id}>
                      <td className="py-2 pr-3 font-medium text-ink">{a.purpose}</td>
                      <td className="py-2 pr-3 uppercase text-ink-soft">{a.provider}</td>
                      <td className="py-2 pr-3 tabular-nums">{a.detected_entity_count}</td>
                      <td className="py-2">
                        <Badge tone={a.security_decision === "PASS" ? "success" : "danger"}>{a.security_decision || "N/A"}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Security and governance events</h2>
          {!data?.events.length ? (
            <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No events recorded" />
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {data.events.slice(0, 8).map((ev) => (
                <li key={ev.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{ev.event_type}</span>
                    <Badge tone={ev.severity === "high" || ev.severity === "critical" ? "danger" : "neutral"}>{ev.severity}</Badge>
                  </div>
                  <div className="mt-1 truncate text-ink-soft">
                    {ev.outcome}
                    {ev.details?.reason ? ` · ${String(ev.details.reason)}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};
