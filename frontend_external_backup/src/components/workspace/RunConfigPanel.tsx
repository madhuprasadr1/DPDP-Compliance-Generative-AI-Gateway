import React from "react";
import { FlaskConical } from "lucide-react";
import type { RunConfig } from "../../hooks/useWorkspaceItems";
import { Field, inputClass } from "../ui/primitives";
import { cn } from "../ui/cn";

export const CATEGORIES = [
  { value: "loan_application", label: "Loan application" },
  { value: "kyc_document", label: "KYC document" },
  { value: "support_ticket", label: "Customer support ticket" },
  { value: "insurance_claim", label: "Insurance claim" },
];

export const PURPOSES = [
  { value: "loan_underwriting", label: "Loan underwriting" },
  { value: "kyc_verification", label: "KYC verification" },
  { value: "customer_support", label: "Customer support" },
  { value: "insurance_claims", label: "Insurance claims" },
  { value: "marketing_analytics", label: "Marketing analytics (blocks Aadhaar)" },
  { value: "document_summarization", label: "Document summarization" },
];

const Toggle: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
  title: string;
  description: string;
  tone?: "brand" | "danger";
  icon?: React.ReactNode;
}> = ({ checked, onChange, title, description, tone = "brand", icon }) => (
  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3 transition-colors hover:border-slate-300">
    <span className="relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        className={cn(
          "absolute inset-0 rounded-full bg-slate-300 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2",
          tone === "brand" ? "peer-checked:bg-brand-600" : "peer-checked:bg-rose-600"
        )}
      />
      <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
    </span>
    <span className="min-w-0">
      <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
        {icon}
        {title}
      </span>
      <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{description}</span>
    </span>
  </label>
);

export const RunConfigPanel: React.FC<{
  config: RunConfig;
  onChange: (patch: Partial<RunConfig>) => void;
  role?: string;
}> = ({ config, onChange, role }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-1 gap-3">
      <Field label="Document category" htmlFor="cfg-category">
        <select id="cfg-category" value={config.category} onChange={(e) => onChange({ category: e.target.value })} className={inputClass}>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Processing purpose" htmlFor="cfg-purpose">
        <select id="cfg-purpose" value={config.purpose} onChange={(e) => onChange({ purpose: e.target.value })} className={inputClass}>
          {PURPOSES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="External LLM provider" htmlFor="cfg-provider">
        <select id="cfg-provider" value={config.provider} onChange={(e) => onChange({ provider: e.target.value })} className={inputClass}>
          <option value="gemini">Google Gemini (primary)</option>
          <option value="openai">OpenAI (secondary)</option>
        </select>
      </Field>
      <Field label="Task for the LLM" htmlFor="cfg-task">
        <textarea
          id="cfg-task"
          rows={3}
          value={config.task}
          onChange={(e) => onChange({ task: e.target.value })}
          className={cn(inputClass, "resize-none leading-relaxed")}
        />
      </Field>
    </div>

    <div className="space-y-2">
      <Toggle
        checked={config.restore}
        onChange={(restore) => onChange({ restore })}
        title="Restore originals locally"
        description={`Swap vault tokens back into the response${role ? ` if your role (${role}) is authorised` : ""}.`}
      />
      <Toggle
        checked={config.tamper}
        onChange={(tamper) => onChange({ tamper })}
        tone="danger"
        icon={<FlaskConical className="h-3.5 w-3.5 text-rose-600" />}
        title="Simulate post-masking tamper"
        description="Injects raw PII after masking to prove the outbound gate fails closed."
      />
    </div>
  </div>
);
