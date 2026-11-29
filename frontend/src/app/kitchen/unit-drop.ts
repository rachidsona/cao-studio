/**
 * Où un meuble d'un plan pris dans la 3D (app/cabinet-drag.ts) serait lâché : sur un autre meuble de son mur (ils
 * échangent leurs places), entre deux avec Ctrl (il s'y insère), au-delà d'un angle (il passe sur le mur d'à côté) ;
 * sinon il glisse comme avant. Le geste se fait par document/unit-moves.ts.
 */
import { runSpots } from "../../document/appliance-swap";
import { kitchenPlanIn } from "../../document/kitchen-floor";
import { pieceItemOf, type PlanItem } from "../../document/kitchen-plan-add";
import { kitchenFromPlan } from "../../document/kitchen-plan-build";
import { kitchenRoomInfo } from "../../document/kitchen-plan-room";
import { kitchenRuns } from "../../document/kitchen-plan-shapes";
import { slideRoom } from "../../document/kitchen-slide";
import type { CadDocument, Vec3 } from "../../document/types";
import { runPast, unitName, withUnitInserted, withUnitsSwapped, withUnitToNextWall } from "../../document/unit-moves";
import type { Held } from "./held-drag";

export type DropMode = { kind: "swap"; with: PlanItem; name: string } | { kind: "insert"; before: string | null; name: string } | { kind: "wall"; side: "left" | "right"; name: string };

/** Beyond the end of its run by this much (mm), it is taken past the corner. */
const PAST = 200;

/** The unit of a plan a dragged cabinet or caisson stands for. */
export const unitOfDrag = (doc: CadDocument, cabinetId: string, held?: Held): PlanItem | null => (held ? { plan: held.plan, run: held.run, item: held.item } : pieceItemOf(doc, cabinetId));

/** What letting the unit go with its middle at `center` (on the floor) would do; null: a plain slide. */
export function dropMode(doc: CadDocument, unit: PlanItem, center: Vec3, insert: boolean): DropMode | null {
  const plan = kitchenPlanIn(doc, unit.plan);
  const run = plan ? kitchenRuns(plan).find((r) => r.id === unit.run) : undefined;
  const at = runSpots(doc, unit.plan, unit.run);
  // A wall unit: it slides only.
  if (!plan || !run || !at || !at.spots.some((p) => p.item.id === unit.item)) return null;
  const u = at.u(center);
  for (const [side, past] of [["left", u < -PAST], ["right", u > run.length + PAST]] as const) {
    const next = past ? runPast(plan, run, side) : null;
    if (next) return { kind: "wall", side, name: next.run.label };
  }
  const others = at.spots.filter((p) => p.item.id !== unit.item).sort((a, b) => a.at - b.at);
  const label = (id: string) => unitName(doc, plan.runs![unit.run]!.find((i) => i.id === id)!);
  if (insert) {
    const before = others.find((p) => p.at + p.item.width / 2 > u);
    return { kind: "insert", before: before?.item.id ?? null, name: before ? label(before.item.id) : "" };
  }
  const over = others.find((p) => u >= p.at && u <= p.at + p.item.width);
  return over ? { kind: "swap", with: { ...unit, item: over.item.id }, name: label(over.item.id) } : null;
}

/** What the grip says while it would be so. */
export const dropText = (m: DropMode): string =>
  m.kind === "swap" ? `⇄ Échanger avec « ${m.name} »` : m.kind === "insert" ? (m.before ? `↳ Insérer avant « ${m.name} »` : "↳ Mettre au bout") : `↪ Passer sur le ${m.name}`;

/** The gesture done. */
export function withDrop(doc: CadDocument, unit: PlanItem, m: DropMode): CadDocument | string {
  return m.kind === "swap" ? withUnitsSwapped(doc, unit, m.with) : m.kind === "insert" ? withUnitInserted(doc, unit, m.before) : withUnitToNextWall(doc, unit, m.side);
}

/**
 * The free room along its wall a unit of a plan has beside it, as the plan has it (not the bodies of the 3D: an
 * appliance's room holds even with no body there), in the world along `axis`: from where to where it may go.
 */
export function planRoom(doc: CadDocument, unit: PlanItem, box: [Vec3, Vec3], axis: number): [number, number] | null {
  const plan = kitchenPlanIn(doc, unit.plan);
  const at = runSpots(doc, unit.plan, unit.run);
  const fill = plan ? kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills[unit.run] : undefined;
  if (!at || !fill) return null;
  const [lo, hi] = slideRoom(fill, unit.item);
  // The run goes the world's way along the axis, or the other.
  return at.wall[axis]! >= 0 ? [box[0][axis]! + lo, box[1][axis]! + hi] : [box[0][axis]! - hi, box[1][axis]! - lo];
}
