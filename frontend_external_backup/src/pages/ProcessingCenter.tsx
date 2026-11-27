import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertOctagon, Fingerprint, Play, SlidersHorizontal, Trash2 } from "lucide-react";
import useSWR from "swr";
import { api } from "../services/api";
import type { DatasetSample } from "../types/api";
import { useAuth } from "../contexts/AuthContext";
import { useWorkspaceItems, type RunConfig } from "../hooks/useWorkspaceItems";
import { DocumentViewer } from "../components/document/DocumentViewer";
import { Dropzone } from "../components/workspace/Dropzone";
import { DocumentTray } from "../components/workspace/DocumentTray";
import { DetectionsPanel } from "../components/workspace/DetectionsPanel";
import { RunConfigPanel } from "../components/workspace/RunConfigPanel";
import { Pipeline } from "../components/workspace/Pipeline";
import { ResultPanel } from "../components/workspace/ResultPanel";
import { Alert, Badge, Button, Card, PageHeader, Segmented } from "../components/ui/primitives";

const DEMO_TEXT = `RETAIL HOME LOAN APPLICATION
Applicant Name: Aarav Sharma
DOB: 14/08/1991
Aadhaar Number: 2345 6789 0125
PAN Number: ABCPS1020A
Residential Address: Flat 402, Sai Krupa Residency, 4th Main, Vidyanagar, Davangere, Karnataka - 577005
Mobile: +91 9845012300 | Email: aarav.sharma@example.in
Disbursement Bank A/c No: 304958102900 (IFSC: SBIN0004100)
Declaration: I, Aarav Sharma, confirm my PAN ABCPS1020A for loan sanction of INR 18,50,000.`;

const DEFAULT_CONFIG: RunConfig = {
  category: "loan_application",
  purpose: "loan_underwriting",
  provider: "gemini",
  task: "Summarize this document concisely for risk review and list key verification items while preserving all placeholder tokens verbatim.",
  restore: true,
  tamper: false,
};

type RailTab = "detections" | "configure";

export const ProcessingCenter: React.FC = () => {
  const { user } = useAuth();
  const [config, setConfig] = useState<RunConfig>(DEFAULT_CONFIG);
  const configRef = useRef(config);
  configRef.current = config;
  const getConfig = useCallback(() => configRef.current, []);

  const { items, activeId, setActiveId, addFiles, addText, rescan, process, remove } = useWorkspaceItems(getConfig);
  const { data: samples = [] } = useSWR<DatasetSample[]>("dataset-samples", () => api.datasetSamples().catch(() => []));

  const [rail, setRail] = useState<RailTab>("detections");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const active = items.find((i) => i.id === activeId) ?? null;
  const doc = active?.doc ?? null;

  useEffect(() => {
    setSelectedId(null);
  }, [activeId]);

  useEffect(() => {
    if (active?.result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [active?.result]);

  const patchConfig = (patch: Partial<RunConfig>) => setConfig((c) => ({ ...c, ...patch }));

  const loadSample = (s: DatasetSample) => {
    patchConfig({ category: s.category, purpose: s.purpose });
    configRef.current = { ...configRef.current, category: s.category, purpose: s.purpose };
    addText(`${s.doc_id} · ${s.title}.txt`, s.text);
  };

  const canRun = !!doc && doc.text.trim().length > 0 && !active?.processing && !active?.analyzing;
  const hasItems = items.length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Privacy workspace"
        description="Upload a real document, see exactly what is sensitive, and send only a masked version to an external LLM. Everything up to the gate runs on your side."
        actions={
          hasItems && (
            <Button
              variant="primary"
              size="lg"
              disabled={!canRun}
              loading={active?.processing}
              onClick={() => active && void process(active.id)}
              icon={<Play className="h-4 w-4" />}
            >
              {active?.processing ? "Enforcing policy…" : "Run privacy gateway"}
            </Button>
          )
        }
      />

      <Pipeline
        analysis={active?.analysis ?? null}
        analyzing={!!active?.analyzing}
        processing={!!active?.processing}
        result={active?.result ?? null}
      />

      {active?.runError && (
        <Alert tone="danger" title="Something went wrong" icon={<AlertOctagon className="h-4 w-4" />}>
          {active.runError}
        </Alert>
      )}

      {!hasItems ? (
        <Dropzone samples={samples} onFiles={(f) => void addFiles(f)} onText={addText} onSample={loadSample} onDemo={() => addText("Home loan application (demo).txt", DEMO_TEXT)} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-4">
            <DocumentTray items={items} activeId={activeId} onSelect={setActiveId} onRemove={remove} />

            {active?.status === "extracting" && (
              <Card className="flex h-[640px] flex-col items-center justify-center gap-4 p-8 text-center" role="status">
                <div className="h-1.5 w-64 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all duration-300"
                    style={{ width: `${Math.max(active.progress.fraction * 100, 4)}%` }}
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold text-ink">{active.progress.label}</div>
                  <p className="mt-1 text-xs text-ink-muted">{active.name} is being read in your browser.</p>
                </div>
              </Card>
            )}

            {active?.status === "error" && (
              <Card className="flex h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
                <AlertOctagon className="h-8 w-8 text-rose-500" />
                <div className="text-sm font-semibold text-ink">{active.name} could not be read</div>
                <p className="max-w-sm text-xs text-ink-muted">{active.error}</p>
                <Button size="sm" onClick={() => remove(active.id)} icon={<Trash2 className="h-3.5 w-3.5" />}>
                  Remove file
                </Button>
              </Card>
            )}

            {doc && active && (
              <>
                {doc.notes.map((n) => (
                  <Alert key={n} tone="warning">
                    {n}
                  </Alert>
                ))}
                <DocumentViewer
                  key={doc.id}
                  doc={doc}
                  analysis={active.analysis}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  scanning={active.analyzing}
                  gatewayVerified={active.result?.security_decision === "PASS"}
                />
              </>
            )}

            <Dropzone compact samples={samples} onFiles={(f) => void addFiles(f)} onText={addText} onSample={loadSample} onDemo={() => addText("Home loan application (demo).txt", DEMO_TEXT)} />
          </div>

          <aside className="xl:sticky xl:top-20">
            <Card className="p-4">
              <div className="mb-4 flex items-center justify-between gap-2">
                <Segmented<RailTab>
                  label="Side panel"
                  value={rail}
                  onChange={setRail}
                  options={[
                    { value: "detections", label: "Detections", icon: <Fingerprint className="h-3.5 w-3.5" /> },
                    { value: "configure", label: "Configure", icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
                  ]}
                />
                {active?.analysis && <Badge tone="brand">{active.analysis.entity_count}</Badge>}
              </div>
              {rail === "detections" ? (
                <DetectionsPanel
                  analysis={active?.analysis ?? null}
                  analyzing={!!active?.analyzing}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onRescan={() => active && rescan(active.id)}
                />
              ) : (
                <RunConfigPanel config={config} onChange={patchConfig} role={user?.role} />
              )}
            </Card>
          </aside>
        </div>
      )}

      {active?.result && doc && (
        <div ref={resultRef} className="scroll-mt-20">
          <ResultPanel result={active.result} originalText={doc.text} />
        </div>
      )}
    </div>
  );
};
