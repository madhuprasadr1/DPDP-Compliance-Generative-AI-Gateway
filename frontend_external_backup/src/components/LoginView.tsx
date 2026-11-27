import React, { useState } from "react";
import { ArrowRight, EyeOff, FileSearch, ShieldCheck, Undo2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Alert, Button, Field, inputClass } from "./ui/primitives";

const DEMO_ACCOUNTS = [
  { label: "Admin", note: "Full control and restore", email: "admin@bharatfin.in", pwd: "Admin@2026!" },
  { label: "Privacy officer", note: "Policies and restore", email: "privacy@bharatfin.in", pwd: "Privacy@2026!" },
  { label: "Loan analyst", note: "Submit only, restore blocked", email: "analyst@bharatfin.in", pwd: "Analyst@2026!" },
  { label: "Compliance auditor", note: "Read and export only", email: "auditor@bharatfin.in", pwd: "Auditor@2026!" },
];

const POINTS = [
  { icon: <FileSearch className="h-4 w-4" />, text: "Documents are read and scanned on your side first" },
  { icon: <EyeOff className="h-4 w-4" />, text: "Only masked text ever reaches an external model" },
  { icon: <Undo2 className="h-4 w-4" />, text: "Originals are restored locally, for authorised roles" },
];

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const signIn = async (e: string, p: string) => {
    setSubmitting(true);
    setError(null);
    try {
      await login(e, p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl"
        />
        <div aria-hidden="true" className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="text-base font-semibold">Privacy Gateway</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-balance">
            Use AI on real documents without sending real identities.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300 text-pretty">
            Aadhaar, PAN, addresses and bank details are detected, masked and verified before anything leaves your
            network. DPDP-ready, with an audit trail that never stores raw PII.
          </p>
          <ul className="mt-8 space-y-3">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-sm text-slate-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">{p.icon}</span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-slate-400">MineArena 1.0 · PS-02</p>
      </section>

      <section className="flex items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span className="text-base font-semibold text-ink">Privacy Gateway</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-ink-soft">Use your enterprise account to open the control plane.</p>

          {error && (
            <div className="mt-5">
              <Alert tone="danger">{error}</Alert>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void signIn(email, password);
            }}
            className="mt-6 space-y-4"
          >
            <Field label="Email" htmlFor="login-email">
              <input
                id="login-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@company.in"
              />
            </Field>
            <Field label="Password" htmlFor="login-password">
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full" icon={<ArrowRight className="h-4 w-4" />}>
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8">
            <div className="mb-2 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <span className="h-px flex-1 bg-line" />
              Demo accounts
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(a.pwd);
                    void signIn(a.email, a.pwd);
                  }}
                  className="rounded-xl border border-line bg-white px-3 py-2.5 text-left transition-all hover:border-brand-300 hover:shadow-card disabled:opacity-50"
                >
                  <span className="block text-[13px] font-semibold text-ink">{a.label}</span>
                  <span className="block text-[11px] text-ink-muted">{a.note}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
