/**
 * « Meubles de cuisine » lié au Plan de cuisine : dans un projet qui a un plan, un meuble du catalogue (ou un des siens) se
 * range dans un de ses linéaires, comme dans l'éditeur de linéaire (features/kitchen-run-items.ts) — après le meuble donné
 * s'il vient du plan, sinon au bout de sa rangée sur le premier linéaire où il tient sans en chasser un autre —, et la
 * cuisine est refaite en une seule annulation (kitchen-floor.ts). Chaque caisson fait par le plan se relie à son meuble
 * du linéaire. Pur.
 */
import type { CatalogEntry } from "./kitchen-catalog";
import { kitchenPlanIn, kitchenPlanOf, kitchenRunOf, withKitchenBuilt } from "./kitchen-floor";
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { kitchenRuns, kitchenSizes, runGeometry, type KitchenRun } from "./kitchen-plan-shapes";
import { findFeature } from "./operations";
import type { CadDocument } from "./types";
import { entryItem, fillRun, insertItem, type RunFill } from "../features/kitchen-run-items";

/** A unit of a run of a plan. */
export interface PlanItem {
  plan: string;
  run: string;
  item: string;
}

/** The cabinets the plan made on a run, in order, each with the unit of the run it is. */
/** What a plan lays out, made once per document: the Navigator asks for each of its bodies, at each selection. */
const builds = new WeakMap<CadDocument, Map<string, ReturnType<typeof kitchenFromPlan>>>();
function planBuilt(doc: CadDocument, planId: string, plan: NonNullable<ReturnType<typeof kitchenPlanIn>>): ReturnType<typeof kitchenFromPlan> {
  const known = builds.get(doc) ?? new Map<string, ReturnType<typeof kitchenFromPlan>>();
  builds.set(doc, known);
  if (!known.has(planId)) known.set(planId, kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)));
  return known.get(planId)!;
}

export function runCabinets(doc: CadDocument, planId: string, runId: string): { cabinet: string; item?: string }[] {
  const plan = kitchenPlanIn(doc, planId);
  if (!plan) return [];
  const units = planBuilt(doc, planId, plan).units.filter((u) => u.run === runId);
  const cabinets = (plan.made?.[runId] ?? []).filter((id) => findFeature(doc, id)?.type === "cabinet");
  // The plan changed since the kitchen was made (the room, a rule of how it lays out): one by one by order no longer
  // holds; each cabinet is then its unit by its name, when one unit of the run has that name.
  if (units.length !== cabinets.length) {
    return cabinets.map((cabinet) => {
      const named = units.filter((u) => u.name === findFeature(doc, cabinet)?.name);
      return named.length === 1 && named[0]!.item ? { cabinet, item: named[0]!.item } : { cabinet };
    });
  }
  return cabinets.map((cabinet, i) => ({ cabinet, ...(units[i]!.item ? { item: units[i]!.item } : {}) }));
}

/** The unit of the plan a cabinet is, or null (a cabinet set apart, a corner unit). */
export function planItemOf(doc: CadDocument, cabinetId: string): PlanItem | null {
  const owner = kitchenRunOf(doc, cabinetId);
  if (!owner) return null;
  const item = runCabinets(doc, owner.plan, owner.run).find((c) => c.cabinet === cabinetId)?.item;
  return item ? { ...owner, item } : null;
}

/**
 * The caisson of the unit a piece of a run belongs to, when that unit is made of several pieces (a fridge's surround:
 * its sides, its fridge, its caisson); null for any other piece. The piece is found by its name among what the plan
 * lays out on its run; two of the same name, of two units, tell nothing.
 */
export function planUnitCabinet(doc: CadDocument, featureId: string): string | null {
  // Asked for each body shown: worked out once per document.
  const known = unitCabinets.get(doc) ?? new Map<string, string | null>();
  unitCabinets.set(doc, known);
  if (!known.has(featureId)) known.set(featureId, unitCabinet(doc, featureId));
  return known.get(featureId)!;
}
const unitCabinets = new WeakMap<CadDocument, Map<string, string | null>>();

function unitCabinet(doc: CadDocument, featureId: string): string | null {
  const owner = kitchenRunOf(doc, featureId);
  const f = findFeature(doc, featureId);
  if (!owner || !f || f.type === "cabinet" || f.type === "fronts") return null;
  const item = namedItem(doc, owner, f.name);
  return item ? (runCabinets(doc, owner.plan, owner.run).find((c) => c.item === item)?.cabinet ?? null) : null;
}

/** The item of the run whose unit lays out a piece of this name: one only, or none. */
function namedItem(doc: CadDocument, owner: { plan: string; run: string }, name: string): string | undefined {
  const plan = kitchenPlanIn(doc, owner.plan);
  if (!plan) return undefined;
  const items = [...new Set(planBuilt(doc, owner.plan, plan).boxes.filter((b) => b.run === owner.run && b.name === name).map((b) => b.item))];
  return items.length === 1 ? items[0] : undefined;
}

/**
 * The unit of a plan's run a piece of the 3D stands for — its caisson, its fronts, another of its pieces (a surround's
 * side, an appliance), a caisson furnished in its room —: its plan, run and item; null for anything else (a worktop…).
 */
export function pieceItemOf(doc: CadDocument, featureId: string): PlanItem | null {
  const f = findFeature(doc, featureId);
  const sketch = f?.type === "sketch" ? f.id : f && "sketch" in f && typeof f.sketch === "string" ? f.sketch : undefined;
  for (const p of sketch ? doc.features : []) {
    const runs = p.type === "sketch" && p.kitchenPlan ? kitchenPlanIn(doc, p.id)?.runs : undefined;
    for (const [run, items] of Object.entries(runs ?? {})) {
      const held = items.find((i) => i.furnished === sketch);
      if (held) return { plan: p.id, run, item: held.id };
    }
  }
  const owner = kitchenRunOf(doc, featureId);
  if (!owner || !f) return null;
  const cabinet = f.type === "cabinet" ? f.id : f.type === "fronts" ? f.cabinet : planUnitCabinet(doc, featureId);
  if (cabinet) return planItemOf(doc, cabinet);
  const item = namedItem(doc, owner, f.name);
  return item ? { ...owner, item } : null;
}

export interface PlanAdd {
  doc: CadDocument;
  plan: string;
  run: KitchenRun;
  item: string;
  /** The cabinet made for it (none for an appliance alone). */
  cabinet: string | null;
  /** What to look at on its run. */
  problems: string[];
  /** Its run filled, with the room left. */
  fill: RunFill;
}

/** Each run of the plan filled as it is, with the room left on it. */
export function planSpace(doc: CadDocument, planId: string): { run: KitchenRun; fill: RunFill }[] {
  const plan = kitchenPlanIn(doc, planId);
  if (!plan) return [];
  const fills = kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills;
  return kitchenRuns(plan).flatMap((run) => (fills[run.id] ? [{ run, fill: fills[run.id]! }] : []));
}

/**
 * `entry` put in the plan of the project (the one of `after`, else the last): after `after` on its run when it fits, else at
 * the end of its row on the first run where it fits. Null: the project has no plan; a string: it fits nowhere.
 */
export function addToKitchenPlan(doc: CadDocument, entry: CatalogEntry, after?: Partial<PlanItem> | null): PlanAdd | string | null {
  const planId = after?.plan ?? kitchenPlanOf(doc)?.id;
  const plan = planId ? kitchenPlanIn(doc, planId) : undefined;
  if (!planId || !plan) return null;
  const room = kitchenRoomInfo(doc, plan);
  const s = kitchenSizes(plan);
  const heights = { worktop: plan.worktopHeight, wallBottom: s.wallBottom, wallTop: s.wallTop };
  const runs = kitchenRuns(plan);
  const first = runs.find((r) => r.id === after?.run);
  for (const run of first ? [first, ...runs.filter((r) => r !== first)] : runs) {
    const items = plan.runs?.[run.id] ?? [];
    const g = runGeometry(plan, run, room?.[run.id]);
    const item = entryItem(items, entry);
    const next = insertItem(items, item, run === first ? after?.item : null);
    // It fits, and pushes nothing out that stood before.
    const before = new Set(fillRun(g, items, heights).missing.map((m) => m.id));
    const fill = fillRun(g, next, heights);
    if (fill.missing.some((m) => !before.has(m.id))) continue;
    const made = withKitchenBuilt(doc, planId, { runs: { ...plan.runs, [run.id]: next } });
    if (typeof made === "string") return made;
    const cabinet = runCabinets(made.doc, planId, run.id).find((c) => c.item === item.id)?.cabinet ?? null;
    return { doc: made.doc, plan: planId, run, item: item.id, cabinet, problems: made.problems.filter((m) => m.startsWith(`${run.label} :`)).map((m) => m.slice(run.label.length + 3)), fill };
  }
  return `${entry.name} ne tient sur aucun linéaire du plan de cuisine.`;
}
