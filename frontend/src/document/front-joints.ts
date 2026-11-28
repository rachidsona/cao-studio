/**
 * Les joints des façades de tiroirs d'un mur : deux meubles voisins (meubles ou caissons en Répartition) dont les
 * joints tombent à quelques millimètres l'un de l'autre se voient — la ligne des tiroirs casse. Ils sont signalés sous
 * « À revoir », avec « Aligner sur le voisin » : la même répartition des tiroirs (leurs parts de hauteur), quand ils en
 * ont autant sur la même hauteur. Pur.
 */
import { frontsParts } from "../features/fronts-parts";
import { nicheGeometry, nicheParts, worldBox } from "../features/niche-parts";
import { kitchenPlanIn } from "./kitchen-floor";
import { runCabinets } from "./kitchen-plan-add";
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { findFeature } from "./operations";
import { PART_SEPARATOR, type CabinetFeature, type CadDocument, type FrontsFeature, type NicheFeature, type SketchFeature, type Vec3 } from "./types";

/** Joints off by more than this and less than `NEAR` show as a broken line (mm). */
const SAME = 1.5;
const NEAR = 30;

export interface UnitDrawers {
  item: string;
  name: string;
  /** The feature that makes its drawers, and how many. */
  feature: string;
  drawers: number;
  /** Its drawer fronts, low and high (mm, up from the floor), from the top. */
  fronts: [number, number][];
}

/** The drawer units of a run, in their order along it: each with one set of drawers. */
export function runDrawers(doc: CadDocument, planId: string, runId: string): UnitDrawers[] {
  const plan = kitchenPlanIn(doc, planId);
  if (!plan) return [];
  const fill = kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills[runId];
  const order = [...(fill?.placed ?? []), ...(fill?.spaces ?? [])].filter((p) => p.row !== "wall").sort((a, b) => a.at - b.at);
  const cabinets = runCabinets(doc, planId, runId);
  return order.flatMap((p): UnitDrawers[] => {
    const own = p.item.furnished
      ? doc.features.filter((f) => f.type === "niche" && f.fill === "drawers" && f.sketch === p.item.furnished)
      : doc.features.filter((f) => f.type === "fronts" && f.layout === "drawers" && cabinets.some((c) => c.item === p.item.id && c.cabinet === f.cabinet));
    const sets = own.flatMap((f) => { const d = drawersOf(doc, f.id); return d ? [{ ...d, item: p.item.id }] : []; });
    // A unit with two sets of drawers side by side: no one line to keep.
    return sets.length === 1 ? sets : [];
  });
}

/** A set of drawers (a Répartition's niche, a cabinet's fronts): its fronts from the top, in the world, each with its body. */
export function drawersOf(doc: CadDocument, featureId: string): (Omit<UnitDrawers, "item"> & { boxes: [Vec3, Vec3][]; bodies: string[] }) | null {
  const f = findFeature(doc, featureId);
  let fronts: { body: string; box: [Vec3, Vec3] }[] = [];
  let name = "";
  if (f?.type === "niche" && f.fill === "drawers") {
    const sketch = findFeature(doc, f.sketch) as SketchFeature | undefined;
    const n = nicheGeometry(f, sketch);
    if (typeof n === "string") return null;
    fronts = nicheParts(f, n).flatMap((x, i) => (x.role === "front" ? [{ body: `${f.id}${PART_SEPARATOR}${i}`, box: worldBox(n, x) }] : []));
    name = sketch?.name ?? "Caisson";
  } else if (f?.type === "fronts" && f.layout === "drawers") {
    const c = findFeature(doc, f.cabinet) as CabinetFeature | undefined;
    fronts = frontsParts(f, c).flatMap((x, i) => (x.role?.kind === "drawer" ? [{ body: `${f.id}${PART_SEPARATOR}${i}`, box: [[0, 1, 2].map((k) => Math.min(x.from[k]!, x.to[k]!)), [0, 1, 2].map((k) => Math.max(x.from[k]!, x.to[k]!))] as [Vec3, Vec3] }] : []));
    name = c?.name ?? "Meuble";
  } else return null;
  fronts.sort((a, b) => b.box[0][2] - a.box[0][2]);
  return { name, feature: featureId, drawers: f.drawers, fronts: fronts.map((x) => [x.box[0][2], x.box[1][2]]), boxes: fronts.map((x) => x.box), bodies: fronts.map((x) => x.body) };
}

/** The drawers with the joint under the front `index` (from the top) put at `z`: the two fronts around it resized, the others as they are. */
export function withJointMoved(doc: CadDocument, featureId: string, index: number, z: number): CadDocument | string {
  const d = drawersOf(doc, featureId);
  if (!d || index < 0 || index >= d.fronts.length - 1) return "Pas de joint à cet endroit.";
  const heights = d.fronts.map(([lo, hi]) => hi - lo);
  const delta = z - (d.fronts[index]![0] + d.fronts[index + 1]![1]) / 2;
  heights[index] = heights[index]! - delta;
  heights[index + 1] = heights[index + 1]! + delta;
  if (Math.min(heights[index]!, heights[index + 1]!) < MIN_FRONT) return `Une façade de tiroir ne descend pas sous ${MIN_FRONT / 10} cm.`;
  return withShares(doc, featureId, heights.map((h) => Math.round(h * 10) / 10));
}

/** A front of drawers lower than this cannot take its handle and its runners (mm). */
const MIN_FRONT = 60;

const withShares = (doc: CadDocument, featureId: string, shares: number[]): CadDocument => ({
  ...doc,
  features: doc.features.map((f) => (f.id !== featureId ? f : f.type === "niche" ? ({ ...f, shares } satisfies NicheFeature) : f.type === "fronts" ? ({ ...f, drawerShares: shares } satisfies FrontsFeature) : f)),
});

/** The joints of a set of drawers: the middle of each gap between two fronts (mm up from the floor). */
const joints = (u: UnitDrawers): number[] => u.fronts.slice(1).map((low, i) => (u.fronts[i]![0] + low[1]) / 2);

/** Two neighbours whose drawer joints nearly meet but not quite: by how much the worst is off. */
export function brokenJoints(units: readonly UnitDrawers[]): { a: UnitDrawers; b: UnitDrawers; off: number }[] {
  return units.slice(1).flatMap((b, i) => {
    const a = units[i]!;
    const offs = joints(a).flatMap((ja) => {
      const near = joints(b).map((jb) => Math.abs(jb - ja)).sort((x, y) => x - y)[0];
      return near !== undefined && near > SAME && near < NEAR ? [near] : [];
    });
    return offs.length ? [{ a, b, off: Math.round(Math.max(...offs)) }] : [];
  });
}

/** `to`'s drawers shared as `from`'s, so their joints meet: when they have as many on the same height. */
export function withDrawersAs(doc: CadDocument, from: UnitDrawers, to: UnitDrawers): CadDocument | string {
  if (from.drawers !== to.drawers || from.fronts.length !== to.fronts.length) return `« ${to.name} » n'a pas autant de tiroirs que « ${from.name} » : réglez-les dans l'outil Tiroirs.`;
  const span = (u: UnitDrawers) => [u.fronts.at(-1)![0], u.fronts[0]![1]];
  const [fa, fb] = [span(from), span(to)];
  if (Math.abs(fa[0]! - fb[0]!) > NEAR || Math.abs(fa[1]! - fb[1]!) > NEAR) return `« ${to.name} » n'a pas ses tiroirs à la même hauteur que « ${from.name} ».`;
  return withShares(doc, to.feature, from.fronts.map(([lo, hi]) => Math.round((hi - lo) * 10) / 10));
}
