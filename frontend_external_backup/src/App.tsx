import React, { useState } from "react";
import { Activity, FileSearch, LogOut, ScanLine, ShieldCheck, Sliders } from "lucide-react";
import { LoginView } from "./components/LoginView";
import { useAuth } from "./contexts/AuthContext";
import { AuditCenter } from "./pages/AuditCenter";
import { CommandCenter } from "./pages/CommandCenter";
import { GovernanceCenter } from "./pages/GovernanceCenter";
import { ProcessingCenter } from "./pages/ProcessingCenter";
import { Badge, Spinner } from "./components/ui/primitives";
import { cn } from "./components/ui/cn";

type WorkspaceTab = "processing" | "command" | "governance" | "audit";

const NAV: Array<{ id: WorkspaceTab; label: string; icon: React.ReactNode }> = [
  { id: "processing", label: "Workspace", icon: <ScanLine className="h-4 w-4" /> },
  { id: "command", label: "Command center", icon: <Activity className="h-4 w-4" /> },
  { id: "governance", label: "Governance", icon: <Sliders className="h-4 w-4" /> },
  { id: "audit", label: "Audit & benchmark", icon: <FileSearch className="h-4 w-4" /> },
];

export default function App() {
  const { user, loading, logout } = useAuth();
  const [tab, setTab] = useState<WorkspaceTab>("processing");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Spinner label="Starting Privacy Gateway…" />
      </div>
    );
  }

  if (!user) return <LoginView />;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-ink">Privacy Gateway</div>
              <div className="hidden text-[11px] text-ink-muted sm:block">{user.org_name}</div>
            </div>
          </div>

          <nav aria-label="Primary" className="flex flex-1 gap-1 overflow-x-auto">
            {NAV.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors",
                    active ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-slate-100 hover:text-ink"
                  )}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right leading-tight md:block">
              <div className="text-[13px] font-semibold text-ink">{user.full_name}</div>
              <Badge tone="neutral" className="mt-0.5 font-mono uppercase">
                {user.role}
              </Badge>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6">
        {tab === "processing" && <ProcessingCenter />}
        {tab === "command" && <CommandCenter onNavigateProcessing={() => setTab("processing")} />}
        {tab === "governance" && <GovernanceCenter />}
        {tab === "audit" && <AuditCenter />}
      </main>
    </div>
  );
}
