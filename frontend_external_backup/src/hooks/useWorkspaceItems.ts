import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../services/api";
import type { AnalyzeResponse, ProcessResponse } from "../types/api";
import {
  createTextDocument,
  disposeDocument,
  extractDocument,
  uid,
  type DocKind,
  type WorkspaceDocument,
} from "../lib/documents";

export interface RunConfig {
  category: string;
  purpose: string;
  provider: string;
  task: string;
  restore: boolean;
  tamper: boolean;
}

export interface WorkItem {
  id: string;
  name: string;
  size: number;
  kind: DocKind;
  status: "extracting" | "ready" | "error";
  progress: { label: string; fraction: number };
  error: string | null;
  doc: WorkspaceDocument | null;
  analysis: AnalyzeResponse | null;
  analyzing: boolean;
  result: ProcessResponse | null;
  processing: boolean;
  runError: string | null;
}

function kindFromFile(file: File): DocKind {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) return "pdf";
  if (file.type.startsWith("image/")) return "image";
  return "text";
}

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function useWorkspaceItems(getConfig: () => RunConfig) {
  const [items, setItems] = useState<WorkItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const itemsRef = useRef<WorkItem[]>([]);
  itemsRef.current = items;

  useEffect(
    () => () => {
      itemsRef.current.forEach((i) => i.doc && disposeDocument(i.doc));
    },
    []
  );

  const patch = useCallback((id: string, changes: Partial<WorkItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...changes } : i)));
  }, []);

  const analyze = useCallback(
    async (id: string, text: string) => {
      patch(id, { analyzing: true, runError: null });
      try {
        const cfg = getConfig();
        const analysis = await api.analyze(text, cfg.category, cfg.purpose);
        patch(id, { analysis, analyzing: false });
      } catch (err) {
        patch(id, { analyzing: false, runError: errorMessage(err, "Local PII analysis failed") });
      }
    },
    [getConfig, patch]
  );

  const addText = useCallback(
    (name: string, text: string) => {
      const doc = createTextDocument(name, text);
      const item: WorkItem = {
        id: doc.id,
        name,
        size: doc.size,
        kind: "text",
        status: "ready",
        progress: { label: "Ready", fraction: 1 },
        error: null,
        doc,
        analysis: null,
        analyzing: false,
        result: null,
        processing: false,
        runError: null,
      };
      setItems((prev) => [...prev, item]);
      setActiveId(item.id);
      void analyze(item.id, text);
    },
    [analyze]
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        const id = uid();
        setItems((prev) => [
          ...prev,
          {
            id,
            name: file.name,
            size: file.size,
            kind: kindFromFile(file),
            status: "extracting",
            progress: { label: "Queued", fraction: 0 },
            error: null,
            doc: null,
            analysis: null,
            analyzing: false,
            result: null,
            processing: false,
            runError: null,
          },
        ]);
        setActiveId((cur) => cur ?? id);
        setActiveId(id);

        try {
          const doc = await extractDocument(file, (label, fraction) => patch(id, { progress: { label, fraction } }));
          patch(id, { doc, status: "ready", progress: { label: "Ready", fraction: 1 } });
          if (doc.text.trim()) {
            void analyze(id, doc.text);
          } else {
            patch(id, { runError: "No readable text was found in this document." });
          }
        } catch (err) {
          patch(id, { status: "error", error: errorMessage(err, "Could not read this file") });
        }
      }
    },
    [analyze, patch]
  );

  const rescan = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (item?.doc) void analyze(id, item.doc.text);
    },
    [analyze]
  );

  const process = useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item?.doc) return;
      const cfg = getConfig();
      patch(id, { processing: true, runError: null });
      try {
        const result = await api.process({
          text: item.doc.text,
          task: cfg.task,
          document_category: cfg.category,
          purpose: cfg.purpose,
          provider: cfg.provider,
          restore_response: cfg.restore,
          simulate_tampered_outbound: cfg.tamper,
        });
        patch(id, { result, processing: false });
      } catch (err) {
        patch(id, { processing: false, runError: errorMessage(err, "Gateway processing failed") });
      }
    },
    [getConfig, patch]
  );

  const remove = useCallback((id: string) => {
    const current = itemsRef.current;
    const removed = current.find((i) => i.id === id);
    if (removed?.doc) disposeDocument(removed.doc);
    const remaining = current.filter((i) => i.id !== id);
    setItems(remaining);
    setActiveId((cur) => (cur === id ? (remaining[remaining.length - 1]?.id ?? null) : cur));
  }, []);

  return { items, activeId, setActiveId, addFiles, addText, rescan, process, remove };
}
