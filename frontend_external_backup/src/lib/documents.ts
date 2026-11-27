import type { PDFDocumentProxy } from "pdfjs-dist";

export type DocKind = "pdf" | "image" | "text";

/**
 * A run of text positioned on a page, expressed in "base page units"
 * (PDF viewport at scale 1, or image pixels). `o` is the baseline origin,
 * `a` the advance vector along the baseline, `u` the "up" vector (glyph height).
 */
export interface TextToken {
  start: number;
  end: number;
  page: number;
  ox: number;
  oy: number;
  ax: number;
  ay: number;
  ux: number;
  uy: number;
}

export interface DocPage {
  width: number;
  height: number;
  extraction: "text-layer" | "ocr";
}

export interface WorkspaceDocument {
  id: string;
  name: string;
  size: number;
  kind: DocKind;
  mime: string;
  text: string;
  tokens: TextToken[];
  pages: DocPage[];
  pdf?: PDFDocumentProxy;
  image?: HTMLImageElement;
  imageUrl?: string;
  notes: string[];
}

export type ProgressFn = (label: string, fraction: number) => void;

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_OCR_PAGES = 10;
const OCR_SCALE = 2;

export const ACCEPTED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".txt", ".md", ".csv"];

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

class TextBuilder {
  text = "";
  tokens: TextToken[] = [];

  separator(sep: string) {
    if (!this.text || !sep) return;
    if (/\s$/.test(this.text) && sep === " ") return;
    this.text += sep;
  }

  token(str: string, page: number, g: Omit<TextToken, "start" | "end" | "page">) {
    const start = this.text.length;
    this.text += str;
    this.tokens.push({ start, end: this.text.length, page, ...g });
  }
}

/* ---------------------------------------------------------------- OCR */

type TessWorker = Awaited<ReturnType<typeof import("tesseract.js").createWorker>>;
let workerPromise: Promise<TessWorker> | null = null;
let ocrProgress: ((fraction: number) => void) | null = null;

async function getOcrWorker(): Promise<TessWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const mod = await import("tesseract.js");
      const api = (mod as unknown as { default?: typeof mod }).default ?? mod;
      return api.createWorker("eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") ocrProgress?.(m.progress);
        },
      });
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

interface OcrWord {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  lineEnd: boolean;
}

async function runOcr(
  source: HTMLCanvasElement | HTMLImageElement,
  onFraction: (fraction: number) => void
): Promise<OcrWord[]> {
  const worker = await getOcrWorker();
  ocrProgress = onFraction;
  try {
    const { data } = await worker.recognize(source, {}, { blocks: true });
    const words: OcrWord[] = [];
    for (const block of data.blocks ?? []) {
      for (const para of block.paragraphs) {
        for (const line of para.lines) {
          const usable = line.words.filter((w) => w.text.trim().length > 0);
          usable.forEach((w, i) =>
            words.push({
              text: w.text.trim(),
              x0: w.bbox.x0,
              y0: w.bbox.y0,
              x1: w.bbox.x1,
              y1: w.bbox.y1,
              lineEnd: i === usable.length - 1,
            })
          );
        }
      }
    }
    return words;
  } finally {
    ocrProgress = null;
  }
}

function appendOcrWords(builder: TextBuilder, words: OcrWord[], page: number, scale: number) {
  words.forEach((w, i) => {
    builder.token(w.text, page, {
      ox: w.x0 / scale,
      oy: w.y1 / scale,
      ax: (w.x1 - w.x0) / scale,
      ay: 0,
      ux: 0,
      uy: -(w.y1 - w.y0) / scale,
    });
    if (i < words.length - 1) builder.separator(w.lineEnd ? "\n" : " ");
  });
}

/* ---------------------------------------------------------------- PDF */

async function extractPdf(file: File, onProgress: ProgressFn): Promise<WorkspaceDocument> {
  onProgress("Loading PDF engine", 0.02);
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;

  const builder = new TextBuilder();
  const pages: DocPage[] = [];
  const notes: string[] = [];
  let ocrPagesDone = 0;
  let ocrSkipped = 0;

  for (let p = 1; p <= pdf.numPages; p++) {
    const base = (p - 1) / pdf.numPages;
    const span = 1 / pdf.numPages;
    onProgress(`Reading page ${p} of ${pdf.numPages}`, 0.05 + base * 0.9);

    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const items = content.items.filter(
      (it): it is Extract<typeof it, { str: string }> => "str" in it
    );
    const charCount = items.reduce((n, it) => n + it.str.trim().length, 0);

    if (builder.text) builder.separator("\n\n");

    if (charCount >= 12) {
      pages.push({ width: viewport.width, height: viewport.height, extraction: "text-layer" });
      let prev: Omit<TextToken, "start" | "end" | "page"> | null = null;
      let pendingBreak = false;

      for (const it of items) {
        if (it.str === "") {
          if (it.hasEOL) pendingBreak = true;
          continue;
        }
        const tx = pdfjs.Util.transform(viewport.transform, it.transform);
        const dirLen = Math.hypot(tx[0], tx[1]) || 1;
        const along = (it.width * viewport.scale) / dirLen;
        const geom = {
          ox: tx[4],
          oy: tx[5],
          ax: tx[0] * along,
          ay: tx[1] * along,
          ux: tx[2],
          uy: tx[3],
        };

        if (prev) {
          if (pendingBreak) {
            builder.separator("\n");
          } else {
            const lineH = Math.hypot(prev.ux, prev.uy) || 1;
            const pl = Math.hypot(prev.ax, prev.ay) || 1;
            const dx = geom.ox - (prev.ox + prev.ax);
            const dy = geom.oy - (prev.oy + prev.ay);
            const dirX = prev.ax / pl;
            const dirY = prev.ay / pl;
            const alongGap = dx * dirX + dy * dirY;
            const across = -dx * dirY + dy * dirX;
            if (Math.abs(across) > lineH * 0.5) builder.separator("\n");
            else if (alongGap > lineH * 0.15 && !/^\s/.test(it.str)) builder.separator(" ");
          }
        }
        builder.token(it.str, p - 1, geom);
        prev = geom;
        pendingBreak = it.hasEOL;
      }
    } else if (ocrPagesDone < MAX_OCR_PAGES) {
      const ocrViewport = page.getViewport({ scale: OCR_SCALE });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(ocrViewport.width);
      canvas.height = Math.floor(ocrViewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable in this browser");
      await page.render({ canvasContext: ctx, viewport: ocrViewport, canvas }).promise;

      onProgress(`Running OCR on page ${p} (scanned page)`, 0.05 + base * 0.9);
      const words = await runOcr(canvas, (f) =>
        onProgress(`Running OCR on page ${p} (scanned page)`, 0.05 + (base + span * f) * 0.9)
      );
      canvas.width = 0;
      canvas.height = 0;
      pages.push({ width: viewport.width, height: viewport.height, extraction: "ocr" });
      appendOcrWords(builder, words, p - 1, OCR_SCALE);
      ocrPagesDone++;
    } else {
      pages.push({ width: viewport.width, height: viewport.height, extraction: "ocr" });
      ocrSkipped++;
    }
    page.cleanup();
  }

  if (ocrPagesDone > 0) notes.push(`${ocrPagesDone} scanned page(s) were read with on-device OCR.`);
  if (ocrSkipped > 0) notes.push(`${ocrSkipped} scanned page(s) beyond the ${MAX_OCR_PAGES}-page OCR limit were not read.`);

  return {
    id: uid(),
    name: file.name,
    size: file.size,
    kind: "pdf",
    mime: file.type || "application/pdf",
    text: builder.text,
    tokens: builder.tokens,
    pages,
    pdf,
    notes,
  };
}

/* -------------------------------------------------------------- Image */

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This image could not be decoded"));
    img.src = url;
  });
}

async function extractImage(file: File, onProgress: ProgressFn): Promise<WorkspaceDocument> {
  const url = URL.createObjectURL(file);
  try {
    onProgress("Decoding image", 0.05);
    const image = await loadImage(url);
    onProgress("Loading OCR engine (first run downloads language data)", 0.1);
    const words = await runOcr(image, (f) => onProgress("Recognising text on-device", 0.15 + f * 0.8));
    const builder = new TextBuilder();
    appendOcrWords(builder, words, 0, 1);

    const notes: string[] = [];
    if (words.length === 0) notes.push("No readable text was found in this image.");

    return {
      id: uid(),
      name: file.name,
      size: file.size,
      kind: "image",
      mime: file.type || "image/*",
      text: builder.text,
      tokens: builder.tokens,
      pages: [{ width: image.naturalWidth, height: image.naturalHeight, extraction: "ocr" }],
      image,
      imageUrl: url,
      notes,
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/* --------------------------------------------------------------- Text */

export function createTextDocument(name: string, text: string, size?: number): WorkspaceDocument {
  return {
    id: uid(),
    name,
    size: size ?? new Blob([text]).size,
    kind: "text",
    mime: "text/plain",
    text,
    tokens: [],
    pages: [],
    notes: [],
  };
}

export async function extractDocument(file: File, onProgress: ProgressFn): Promise<WorkspaceDocument> {
  if (file.size > MAX_FILE_BYTES) throw new Error("File is larger than the 25 MB limit");
  const lower = file.name.toLowerCase();
  if (file.type === "application/pdf" || lower.endsWith(".pdf")) return extractPdf(file, onProgress);
  if (file.type.startsWith("image/")) return extractImage(file, onProgress);
  if (file.type.startsWith("text/") || /\.(txt|md|csv)$/.test(lower)) {
    onProgress("Reading text file", 0.4);
    return createTextDocument(file.name, await file.text(), file.size);
  }
  throw new Error("Unsupported file type. Upload a PDF, image (PNG, JPG, WebP) or text file.");
}

export function disposeDocument(doc: WorkspaceDocument) {
  if (doc.imageUrl) URL.revokeObjectURL(doc.imageUrl);
  void (doc.pdf as { destroy?: () => Promise<void> } | undefined)?.destroy?.();
}
