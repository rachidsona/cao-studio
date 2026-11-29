/**
 * Des étagères ou des cloisons posées, réglées ou ôtées depuis le panneau d'une Répartition, sans ouvrir leur outil : une
 * pose de plus dans une niche, le nombre d'une pose changé, une pose ôtée — la Répartition refaite, ses panneaux avec,
 * en une annulation. Pur.
 */
import { findFeature, uniqueOffsetId } from "./operations";
import type { OffsetRecord, ShelfParams } from "./sketch";
import { removeStep } from "./shelf-removal";
import { withSketchExtrusion } from "./sketch-extrusion";
import type { CadDocument, SketchFeature } from "./types";
import { extrusionGroups, isPartition, isShelves, rebuildChain, shelvesRecord } from "../sketcher/partition-history";

const word = (vertical: boolean) => (vertical ? "Cloisons" : "Étagères");

/** « Étagères 3 », « Cloisons 2 »: one more than the sketch's last. */
function named(records: readonly OffsetRecord[], vertical: boolean): string {
  const pattern = new RegExp(`^${word(vertical)} (\\d+)$`);
  return `${word(vertical)} ${Math.max(0, ...records.map((r) => pattern.exec(r.name)?.[1]).filter((n): n is string => n !== undefined).map(Number)) + 1}`;
}

/** The sketch with these steps, made again from its Répartition, its panels with it; or why not. */
function remade(doc: CadDocument, g: SketchFeature, partition: string, offsets: OffsetRecord[], added?: string): CadDocument | string {
  const rebuilt = rebuildChain({ ...g, offsets }, partition);
  if (typeof rebuilt === "string") return rebuilt;
  if (rebuilt.problems.length) return rebuilt.problems.join(" ");
  return withSketchExtrusion(doc, g.id, { ...g, offsets, ...rebuilt.geometry }, { groups: extrusionGroups(g.offsets ?? [], rebuilt, added ? new Set([added]) : undefined) });
}

/** `count` shelves (or cloisons, `vertical`) in the niche `path` of the Répartition `partition`, equal, at its thickness. */
export function withNicheDivided(doc: CadDocument, sketchId: string, partition: string, path: number[], count: number, vertical: boolean): CadDocument | string {
  const g = findFeature(doc, sketchId);
  const record = g?.type === "sketch" ? (g.offsets ?? []).find((r) => r.id === partition && isPartition(r)) : undefined;
  if (g?.type !== "sketch" || !record || !isPartition(record)) return "Cette Répartition n'existe plus.";
  const input: ShelfParams = { count, thickness: record.step.input.thickness, mode: "equal", fixed: 0, ...(vertical ? { vertical: true as const } : {}) };
  const id = uniqueOffsetId(doc);
  const offsets = [...(g.offsets ?? []), shelvesRecord(id, named(g.offsets ?? [], vertical), partition, path, input, record.step.depth)];
  return remade(doc, g, partition, offsets, id);
}

/** The step `id` (shelves or cloisons) made `count` of them. */
export function withDivisionCount(doc: CadDocument, sketchId: string, id: string, count: number): CadDocument | string {
  const g = findFeature(doc, sketchId);
  const record = g?.type === "sketch" ? (g.offsets ?? []).find((r) => r.id === id) : undefined;
  if (g?.type !== "sketch" || !record || !isShelves(record)) return "Ces étagères n'existent plus.";
  const offsets = (g.offsets ?? []).map((r) => (r === record ? ({ ...r, step: { ...record.step, input: { ...record.step.input, count } } } as OffsetRecord) : r));
  return remade(doc, g, record.step.of, offsets);
}

/** The step `id` taken away, its pieces with it. */
export const withDivisionRemoved = (doc: CadDocument, sketchId: string, id: string): CadDocument => removeStep(doc, sketchId, id);
