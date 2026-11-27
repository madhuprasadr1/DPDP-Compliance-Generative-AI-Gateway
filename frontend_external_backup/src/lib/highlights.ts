import type { DetectedEntity } from "../types/api";
import type { TextToken } from "./documents";

export interface HighlightRect {
  detId: number;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  entity: string;
  tier: "mandatory" | "extended";
}

function boxForRange(t: TextToken, from: number, to: number) {
  const len = Math.max(t.end - t.start, 1);
  const fa = Math.max(0, from - t.start) / len;
  const fb = Math.min(len, to - t.start) / len;
  const p0x = t.ox + t.ax * fa;
  const p0y = t.oy + t.ay * fa;
  const p1x = t.ox + t.ax * fb;
  const p1y = t.oy + t.ay * fb;
  const dx = -t.ux * 0.2;
  const dy = -t.uy * 0.2;
  const xs = [p0x + dx, p1x + dx, p0x + t.ux, p1x + t.ux];
  const ys = [p0y + dy, p1y + dy, p0y + t.uy, p1y + t.uy];
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function computeHighlights(tokens: TextToken[], detections: DetectedEntity[]): HighlightRect[] {
  const out: HighlightRect[] = [];
  detections.forEach((det, detId) => {
    const pieces: HighlightRect[] = [];
    for (const t of tokens) {
      if (t.end <= det.start || t.start >= det.end) continue;
      pieces.push({
        detId,
        page: t.page,
        ...boxForRange(t, det.start, det.end),
        entity: det.entity_type,
        tier: det.category_tier,
      });
    }
    // Merge neighbouring pieces on the same line so one entity reads as one block.
    const merged: HighlightRect[] = [];
    for (const piece of pieces) {
      const last = merged[merged.length - 1];
      if (
        last &&
        last.page === piece.page &&
        Math.abs(last.y - piece.y) < piece.h * 0.5 &&
        piece.x - (last.x + last.w) < piece.h * 0.7
      ) {
        const right = Math.max(last.x + last.w, piece.x + piece.w);
        const bottom = Math.max(last.y + last.h, piece.y + piece.h);
        last.x = Math.min(last.x, piece.x);
        last.y = Math.min(last.y, piece.y);
        last.w = right - last.x;
        last.h = bottom - last.y;
      } else {
        merged.push({ ...piece });
      }
    }
    out.push(...merged);
  });
  return out;
}

export function rotateRect<T extends { x: number; y: number; w: number; h: number }>(
  r: T,
  pageW: number,
  pageH: number,
  rotation: number
): T {
  switch (((rotation % 360) + 360) % 360) {
    case 90:
      return { ...r, x: pageH - (r.y + r.h), y: r.x, w: r.h, h: r.w };
    case 180:
      return { ...r, x: pageW - (r.x + r.w), y: pageH - (r.y + r.h) };
    case 270:
      return { ...r, x: r.y, y: pageW - (r.x + r.w), w: r.h, h: r.w };
    default:
      return r;
  }
}
