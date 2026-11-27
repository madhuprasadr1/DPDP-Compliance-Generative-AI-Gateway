import React, { useEffect, useState } from "react";
import useSWR from "swr";
import { Check, Lock, Save, Shield, Users } from "lucide-react";
import { api } from "../services/api";
import type { PrivacyPolicy } from "../types/api";
import { useAuth } from "../contexts/AuthContext";
import { Alert, Badge, Button, Card, PageHeader, Spinner } from "../components/ui/primitives";
import { cn } from "../components/ui/cn";

const MANDATORY_ENTITIES = ["PERSON", "AADHAAR", "PAN", "GSTIN", "VOTER_ID", "PASSPORT", "ADDRESS"];
const PROVIDERS = ["gemini", "openai"];

const ROLES = [
  { name: "Admin / security officer", text: "Submit, mask, restore, manage policies, export audits." },
  { name: "Privacy officer", text: "Submit, authorised restore, policy governance, DPDP reports." },
  { name: "Analyst / developer", text: "Can process masked prompts. Restoration is denied (403).", warn: true },
  { name: "Compliance auditor", text: "Read-only audit logs, metrics and evidence export." },
];

export const GovernanceCenter: React.FC = () => {
  const { user } = useAuth();
  const { data, error: loadError, isLoading } = useSWR("policies", () => api.policies());
  const [policies, setPolicies] = useState<PrivacyPolicy[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canEdit = user?.permissions.includes("policy:write") ?? false;

  useEffect(() => {
    if (data) setPolicies(data);
  }, [data]);

  const update = (id: string, fn: (p: PrivacyPolicy) => PrivacyPolicy) =>
    setPolicies((prev) => prev.map((p) => (p.id === id ? fn(p) : p)));

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const save = async (policy: PrivacyPolicy) => {
    setSavingId(policy.id);
    setMessage(null);
    setError(null);
    try {
      const updated = await api.updatePolicy(policy.id, {
        allowed_providers: policy.allowed_providers,
        blocked_entities: policy.blocked_entities,
        allow_restoration_roles: policy.allow_restoration_roles,
        retention_days: policy.retention_days,
        mapping_ttl_seconds: policy.mapping_ttl_seconds,
      });
      setPolicies((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setMessage(`Saved "${updated.name}" as version ${updated.version}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update policy");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance"
        description="Purpose-based policies, entity blocking, provider allowlists and who may restore original values."
      />

      {message && (
        <Alert tone="success" icon={<Check className="h-4 w-4" />}>
          {message}
        </Alert>
      )}
      {(error || loadError) && <Alert tone="danger">{error ?? (loadError instanceof Error ? loadError.message : "Failed to load policies")}</Alert>}
      {!canEdit && !isLoading && <Alert tone="info">Your role has read-only access to policies.</Alert>}

      <Card className="p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Users className="h-4 w-4 text-brand-600" /> Role separation
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ROLES.map((r) => (
            <div
              key={r.name}
              className={cn("rounded-xl border p-3", r.warn ? "border-amber-200 bg-amber-50/60" : "border-line bg-slate-50/60")}
            >
              <div className={cn("text-[13px] font-semibold", r.warn ? "text-amber-900" : "text-ink")}>{r.name}</div>
              <p className={cn("mt-1 text-xs leading-relaxed", r.warn ? "text-amber-800" : "text-ink-soft")}>{r.text}</p>
            </div>
          ))}
        </div>
      </Card>

      {isLoading ? (
        <Spinner label="Loading policies…" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {policies.map((pol) => (
            <Card key={pol.id} className="space-y-5 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Shield className="h-4 w-4 text-brand-600" />
                    {pol.name}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-ink-muted">
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-ink-soft">{pol.purpose}</code>
                    <span>v{pol.version}</span>
                  </div>
                </div>
                <Badge tone={pol.is_active ? "success" : "neutral"}>{pol.is_active ? "Active" : "Inactive"}</Badge>
              </div>

              <fieldset>
                <legend className="mb-2 text-xs font-semibold text-ink-soft">Blocked entities (fail-closed for this purpose)</legend>
                <div className="flex flex-wrap gap-1.5">
                  {MANDATORY_ENTITIES.map((ent) => {
                    const blocked = pol.blocked_entities.includes(ent);
                    return (
                      <button
                        key={ent}
                        type="button"
                        disabled={!canEdit}
                        aria-pressed={blocked}
                        onClick={() => update(pol.id, (p) => ({ ...p, blocked_entities: toggle(p.blocked_entities, ent) }))}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors disabled:cursor-default",
                          blocked
                            ? "border-rose-300 bg-rose-50 text-rose-700"
                            : "border-line bg-slate-50 text-ink-soft enabled:hover:bg-slate-100"
                        )}
                      >
                        {blocked ? `Blocked · ${ent}` : ent}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <fieldset>
                  <legend className="mb-2 text-xs font-semibold text-ink-soft">Allowed providers</legend>
                  <div className="flex gap-2">
                    {PROVIDERS.map((prov) => {
                      const active = pol.allowed_providers.includes(prov);
                      return (
                        <button
                          key={prov}
                          type="button"
                          disabled={!canEdit}
                          aria-pressed={active}
                          onClick={() => update(pol.id, (p) => ({ ...p, allowed_providers: toggle(p.allowed_providers, prov) }))}
                          className={cn(
                            "rounded-lg border px-3 py-1 text-xs font-semibold uppercase transition-colors disabled:cursor-default",
                            active ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line bg-slate-50 text-ink-muted"
                          )}
                        >
                          {prov}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <div>
                  <div className="mb-2 text-xs font-semibold text-ink-soft">Vault TTL and audit retention</div>
                  <div className="font-mono text-xs text-ink">
                    {pol.mapping_ttl_seconds}s · {pol.retention_days} days
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <Lock className="h-3 w-3" />
                  Restore roles: {pol.allow_restoration_roles.join(", ") || "none"}
                </div>
                {canEdit && (
                  <Button size="sm" variant="primary" loading={savingId === pol.id} onClick={() => void save(pol)} icon={<Save className="h-3.5 w-3.5" />}>
                    Save policy
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
