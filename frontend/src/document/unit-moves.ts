/**
 * Les gestes d'un meuble d'un plan de cuisine pris dans la 3D (app/cabinet-drag.ts), meuble ou caisson en Répartition —
 * le plan refait la cuisine, chaque caisson suit sa place (caisson-follow.ts) :
 * - lâché sur un autre meuble de son mur : ils échangent leurs places ;
 * - lâché entre deux meubles avec Ctrl : il s'y insère, ceux d'après s'écartent — seulement s'il reste de la place
 *   libre plus loin (rien ne sort du linéaire) ;
 * - tiré au-delà d'un angle : il passe sur le mur d'à côté, contre l'angle, sa place d'avant restant libre.
 * Refusé, avec la raison, quand ce n'est pas possible. Pur.
 */
import { kitchenPlanIn, withKitchenBuilt } from "./kitchen-floor";
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { jointOf, kitchenRuns, type KitchenRun } from "./kitchen-plan-shapes";
import type { PlanItem } from "./kitchen-plan-add";
import { findFeature } from "./operations";
import type { CadDocument, KitchenFloorPlan, KitchenRunItem } from "./types";
import { absorbed, pushedOut } from "../features/kitchen-run-absorb";
import { isSpace, itemEntry, newItem, rowOf, SPACE, SPACE_WALL } from "../features/kitchen-run-items";

/** What a unit is called: its caisson's name for one in Répartition (its item is a room kept for it). */
export const unitName = (doc: CadDocument, item: KitchenRunItem): string => (item.furnished ? findFeature(doc, item.furnished)?.name : undefined) ?? itemEntry(item).name;
const fillOf = (doc: CadDocument, plan: KitchenFloorPlan, run: string, items: readonly KitchenRunItem[]) =>
  kitchenFromPlan({ ...plan, runs: { ...plan.runs, [run]: [...items] } }, kitchenRoomInfo(doc, plan)).fills[run]!;

const built = (doc: CadDocument, planId: string, runs: KitchenFloorPlan["runs"]): CadDocument | string => {
  const made = withKitchenBuilt(doc, planId, { runs });
  return typeof made === "string" ? made : made.doc;
};

/** The two units change places on their run. */
export function withUnitsSwapped(doc: CadDocument, a: PlanItem, b: PlanItem): CadDocument | string {
  const plan = kitchenPlanIn(doc, a.plan);
  if (!plan || a.plan !== b.plan || a.run !== b.run) return "Ces deux meubles ne sont pas sur le même mur : glissez-le au-delà de l'angle pour changer de mur.";
  const items = plan.runs?.[a.run] ?? [];
  const [i, j] = [items.findIndex((x) => x.id === a.item), items.findIndex((x) => x.id === b.item)];
  if (i < 0 || j < 0 || i === j) return "Rien à échanger.";
  if (rowOf(itemEntry(items[i]!)) !== rowOf(itemEntry(items[j]!))) return "Un meuble bas et un meuble haut ne s'échangent pas.";
  const swapped = items.map((x, k) => (k === i ? items[j]! : k === j ? items[i]! : x));
  const out = pushedOut(fillOf(doc, plan, a.run, items), fillOf(doc, plan, a.run, swapped));
  if (out.length) return `Pas de place : « ${unitName(doc, out[0]!)} » sortirait du linéaire.`;
  return built(doc, a.plan, { ...plan.runs, [a.run]: swapped });
}

/** The unit put before the unit `before` (null: last of its row), the ones after it moving up into the free room further on. */
export function withUnitInserted(doc: CadDocument, unit: PlanItem, before: string | null): CadDocument | string {
  const plan = kitchenPlanIn(doc, unit.plan);
  const items = plan?.runs?.[unit.run];
  const item = items?.find((x) => x.id === unit.item);
  if (!plan || !items || !item) return "Ce meuble n'est plus sur son linéaire.";
  // Its room left free where it was, taken by the units after it; it goes in before `before`.
  const others = items.filter((x) => x !== item);
  const at = before ? others.findIndex((x) => x.id === before) : others.length;
  if (at < 0) return "Ce meuble n'est plus sur son linéaire.";
  const moved = [...others.slice(0, at), item, ...others.slice(at)];
  const next = absorbed(items, moved, (list) => fillOf(doc, plan, unit.run, list));
  const out = pushedOut(fillOf(doc, plan, unit.run, items), fillOf(doc, plan, unit.run, next));
  if (out.length) return `Pas de place : « ${unitName(doc, out[0]!)} » sortirait du linéaire. Faites d'abord de la place plus loin.`;
  return built(doc, unit.plan, { ...plan.runs, [unit.run]: next });
}

/** The run on the other side of the corner at that end of `run`, and its end there; null at a free end. */
export function runPast(plan: KitchenFloorPlan, run: KitchenRun, side: "left" | "right"): { run: KitchenRun; side: "left" | "right" } | null {
  if (run[side] === "free") return null;
  const joint = jointOf(run, side);
  for (const other of kitchenRuns(plan)) {
    if (other.id === run.id || other.id === "I") continue;
    const end = (["left", "right"] as const).find((s) => other[s] !== "free" && jointOf(other, s) === joint);
    if (end) return { run: other, side: end };
  }
  return null;
}

/** The unit taken to the next wall past the corner at `side` of its run, against that corner; its room left free here. */
export function withUnitToNextWall(doc: CadDocument, unit: PlanItem, side: "left" | "right"): CadDocument | string {
  const plan = kitchenPlanIn(doc, unit.plan);
  const run = plan ? kitchenRuns(plan).find((r) => r.id === unit.run) : undefined;
  const items = plan?.runs?.[unit.run];
  const item = items?.find((x) => x.id === unit.item);
  if (!plan || !run || !items || !item) return "Ce meuble n'est plus sur son linéaire.";
  const past = runPast(plan, run, side);
  if (!past) return "Pas d'autre mur de ce côté : ce bout du linéaire est libre.";
  // Here: its room kept free (a caisson's room goes with it).
  const here = items.map((x) => (x.id !== item.id ? x : newItem(items, rowOf(itemEntry(item)) === "wall" ? SPACE_WALL : SPACE, item.width)));
  // There: against the corner, the room kept free after it taking its width.
  const there = plan.runs?.[past.run.id] ?? [];
  const row = rowOf(itemEntry(item));
  const same = there.filter((x) => rowOf(itemEntry(x)) === row);
  const first = past.side === "left" ? same.find((x) => !isSpace(x) || x.furnished) : [...same].reverse().find((x) => !isSpace(x) || x.furnished);
  const at = first ? there.indexOf(first) + (past.side === "left" ? 0 : 1) : past.side === "left" ? 0 : there.length;
  const put = [...there.slice(0, at), item, ...there.slice(at)];
  const next = absorbed(there, put, (list) => fillOf(doc, plan, past.run.id, list));
  const after = fillOf(doc, plan, past.run.id, next);
  if (after.missing.some((x) => x.id === item.id) || pushedOut(fillOf(doc, plan, past.run.id, there), after).length) return `Pas de place pour « ${unitName(doc, item)} » contre l'angle du ${past.run.label} : faites-y d'abord de la place.`;
  return built(doc, unit.plan, { ...plan.runs, [unit.run]: here, [past.run.id]: next });
}
