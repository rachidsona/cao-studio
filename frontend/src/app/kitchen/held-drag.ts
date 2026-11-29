/**
 * Un caisson en Répartition d'un Plan de cuisine, choisi dans la 3D, a les poignées d'un meuble du plan
 * (app/cabinet-drag.ts) : « ✥ » le fait glisser le long de son mur — son repère déplacé, le plan lui garde sa place
 * (document/kitchen-sync.ts) — et « ↔ » tire sa largeur : celle de sa place dans le linéaire, le caisson refait à
 * elle, son intérieur adapté (document/caisson-follow.ts).
 */
import { kitchenPlanIn, withKitchenBuilt } from "../../document/kitchen-floor";
import { kitchenFromPlan } from "../../document/kitchen-plan-build";
import { kitchenRoomInfo } from "../../document/kitchen-plan-room";
import { absorbed, pushedOut } from "../../features/kitchen-run-absorb";
import { bodyOrigin, deleteFeatures, findFeature, updateFeature } from "../../document/operations";
import { withCaissonRemoved } from "../../document/kitchen-delete-sync";
import { isPartition } from "../../sketcher/partition-history";
import { featureOfBody, type CabinetFeature, type CadDocument, type SketchFeature, type Vec3 } from "../../document/types";

/** What a caisson furnished by hand may be made to (mm), as on the strip (kitchen-strip-edit.ts). */
const WIDTH: [number, number] = [150, 2400];

export interface Held {
  sketch: SketchFeature;
  plan: string;
  run: string;
  item: string;
  width: number;
}

const sketchOf = (doc: CadDocument, body: string) => (findFeature(doc, featureOfBody(bodyOrigin(doc, body))) as { sketch?: string } | undefined)?.sketch;

/** The caisson in Répartition of a plan all the bodies chosen are pieces of, or null. */
export function selectedHeld(doc: CadDocument, bodies: readonly string[]): Held | null {
  const sketches = new Set(bodies.map((b) => sketchOf(doc, b) ?? ""));
  return sketches.size === 1 ? heldOf(doc, [...sketches][0]!) : null;
}

/** The caissons in Répartition of one run of a plan the bodies chosen are pieces of — two or more, nothing else —, or null. */
export function selectedHelds(doc: CadDocument, bodies: readonly string[]): Held[] | null {
  const ids = [...new Set(bodies.map((b) => sketchOf(doc, b) ?? ""))];
  const all = ids.length >= 2 ? ids.map((id) => heldOf(doc, id)) : [];
  if (!all.length || all.some((h) => !h)) return null;
  const held = all as Held[];
  return held.every((h) => h.plan === held[0]!.plan && h.run === held[0]!.run) ? held : null;
}

/**
 * A caisson in Répartition standing alone (« Caisson — … », made of a cabinet: none of a plan holds its room — a
 * casquette made one, a cabinet isolated and furnished) all the bodies chosen are pieces of, or null.
 */
export function selectedLoose(doc: CadDocument, bodies: readonly string[]): SketchFeature | null {
  const ids = new Set(bodies.map((b) => sketchOf(doc, b) ?? ""));
  const id = ids.size === 1 ? [...ids][0]! : "";
  const sketch = id ? findFeature(doc, id) : undefined;
  if (sketch?.type !== "sketch" || !sketch.name.startsWith("Caisson —") || !(sketch.offsets ?? []).some(isPartition) || heldOf(doc, id)) return null;
  return sketch;
}

/** A caisson alone as the grips take one (no plan: it slides freely, its sketch's frame moved). */
export function selectedLooseHeld(doc: CadDocument, bodies: readonly string[]): Held | null {
  const sketch = selectedLoose(doc, bodies);
  const record = sketch ? (sketch.offsets ?? []).find(isPartition) : undefined;
  return sketch && record && isPartition(record) ? { sketch, plan: "", run: "", item: "", width: record.step.input.length } : null;
}

/** Taken away: of a plan, its room left free (kitchen-delete-sync.ts); alone, its panels, doors and sketch. */
export const heldRemoved = (doc: CadDocument, held: Held): CadDocument =>
  held.plan ? withCaissonRemoved(doc, held.sketch.id) : deleteFeatures(doc, [...doc.features.filter((f) => (f.type === "extrude" || f.type === "niche") && f.sketch === held.sketch.id).map((f) => f.id), held.sketch.id]).next;

/** The caisson in Répartition of a plan on this sketch, or null. */
function heldOf(doc: CadDocument, id: string): Held | null {
  const sketch = id ? findFeature(doc, id) : undefined;
  if (sketch?.type !== "sketch" || !sketch.frame) return null;
  for (const f of doc.features) {
    const plan = f.type === "sketch" && f.kitchenPlan ? kitchenPlanIn(doc, f.id) : undefined;
    for (const [run, items] of Object.entries(plan?.runs ?? {})) {
      const item = items.find((i) => i.furnished === id);
      if (item) return { sketch, plan: f.id, run, item: item.id, width: item.width };
    }
  }
  return null;
}

/** Its bodies as displayed: its panels, doors, drawers. */
export const heldBodies = (doc: CadDocument, displayed: readonly string[], held: Held): string[] => displayed.filter((b) => sketchOf(doc, b) === held.sketch.id);

/** As a cabinet for the grips: its name, its width, which way its wall runs. */
export function heldAsCabinet(held: Held): CabinetFeature {
  const [x, y] = held.sketch.frame!.xDir;
  const rotation = Math.abs(x) > 0.5 ? (x > 0 ? 0 : 180) : y > 0 ? 90 : 270;
  return { id: held.sketch.id, type: "cabinet", name: held.sketch.name, width: held.width, rotation, origin: held.sketch.frame!.origin } as unknown as CabinetFeature;
}

/** Slid by `delta` along its wall: its frame moved there (the plan then keeps its room there). */
export const heldSlid = (doc: CadDocument, held: Held, delta: Vec3): CadDocument =>
  updateFeature(doc, held.sketch.id, (f) => (f.type === "sketch" && f.frame ? { ...f, frame: { ...f.frame, origin: f.frame.origin.map((v, k) => v + delta[k]!) as Vec3 } } : f));

/** Its room in the run made `width` wide, the kitchen made again round it; or why not. */
export function heldWidened(doc: CadDocument, held: Held, width: number): CadDocument | string {
  if (width < WIDTH[0] || width > WIDTH[1]) return `La largeur d'un caisson va de ${WIDTH[0] / 10} à ${WIDTH[1] / 10} cm.`;
  const plan = kitchenPlanIn(doc, held.plan);
  const items = plan?.runs?.[held.run];
  if (!items) return "Ce caisson n'est plus sur son linéaire.";
  // The room kept free after it takes the difference, what stands after stays; nothing is pushed out of the run.
  const fill = (list: readonly typeof items[number][]) => kitchenFromPlan({ ...plan!, runs: { ...plan!.runs, [held.run]: [...list] } }, kitchenRoomInfo(doc, plan!)).fills[held.run]!;
  const next = absorbed(items, items.map((i) => (i.id === held.item ? { ...i, width: Math.round(width * 10) / 10 } : i)), fill);
  if (pushedOut(fill(items), fill(next)).length || fill(next).missing.some((i) => i.id === held.item)) return `Pas de place pour l'élargir à ${Math.round(width) / 10} cm : un autre meuble sortirait du linéaire. Faites d'abord de la place après lui.`;
  const built = withKitchenBuilt(doc, held.plan, { runs: { ...plan!.runs, [held.run]: next } });
  return typeof built === "string" ? built : built.doc;
}
