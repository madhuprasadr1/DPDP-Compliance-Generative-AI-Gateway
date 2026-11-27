import React, { useRef, useState } from "react";
import { ClipboardPaste, FileUp, Sparkles } from "lucide-react";
import { ACCEPTED_EXTENSIONS } from "../../lib/documents";
import type { DatasetSample } from "../../types/api";
import { Button, inputClass } from "../ui/primitives";
import { cn } from "../ui/cn";

export const Dropzone: React.FC<{
  compact?: boolean;
  samples: DatasetSample[];
  onFiles: (files: File[]) => void;
  onText: (name: string, text: string) => void;
  onSample: (sample: DatasetSample) => void;
  onDemo: () => void;
}> = ({ compact, samples, onFiles, onText, onSample, onDemo }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");

  const pick = (list: FileList | null) => {
    if (list && list.length) onFiles(Array.from(list));
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files);
        }}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-colors",
          compact ? "px-4 py-5" : "px-6 py-16",
          dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-white hover:border-brand-300"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS.join(",") + ",application/pdf,image/*"}
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload documents"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        {!compact && (
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <FileUp className="h-7 w-7" />
          </span>
        )}
        <h3 className={cn("font-semibold text-ink", compact ? "text-sm" : "text-lg")}>
          {dragging ? "Drop to scan" : compact ? "Add another document" : "Drop a document to scan it locally"}
        </h3>
        {!compact && (
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-soft text-pretty">
            PDFs, scans and photos are read in your browser. Scanned pages go through on-device OCR before any
            detection runs.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button variant="primary" size={compact ? "sm" : "md"} onClick={() => inputRef.current?.click()} icon={<FileUp className="h-4 w-4" />}>
            Choose files
          </Button>
          <Button size={compact ? "sm" : "md"} onClick={() => setPasting((p) => !p)} icon={<ClipboardPaste className="h-4 w-4" />}>
            Paste text
          </Button>
          <Button size={compact ? "sm" : "md"} onClick={onDemo} icon={<Sparkles className="h-4 w-4" />}>
            Try a sample
          </Button>
        </div>
        <p className="mt-3 text-[11px] text-ink-muted">PDF · PNG · JPG · WebP · TXT — up to 25 MB</p>
      </div>

      {samples.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="sample-select" className="shrink-0 text-xs font-semibold text-ink-soft">
            Synthetic Indian documents
          </label>
          <select
            id="sample-select"
            defaultValue=""
            onChange={(e) => {
              const s = samples.find((x) => x.doc_id === e.target.value);
              if (s) onSample(s);
              e.target.value = "";
            }}
            className={cn(inputClass, "py-1.5 text-xs")}
          >
            <option value="" disabled>
              Load a sample…
            </option>
            {samples.map((s) => (
              <option key={s.doc_id} value={s.doc_id}>
                [{s.doc_id}] {s.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {pasting && (
        <div className="mt-3 animate-fade-up space-y-2 rounded-2xl border border-line bg-white p-3">
          <label htmlFor="paste-area" className="text-xs font-semibold text-ink-soft">
            Paste document text
          </label>
          <textarea
            id="paste-area"
            rows={6}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            className={cn(inputClass, "font-mono text-xs")}
            placeholder="Paste an email, ticket or application…"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPasting(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!pasted.trim()}
              onClick={() => {
                onText("Pasted text.txt", pasted);
                setPasted("");
                setPasting(false);
              }}
            >
              Scan text
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
