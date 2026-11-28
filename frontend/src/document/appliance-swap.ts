/**
 * Mettre un appareil sur un autre meuble de son mur (clic droit sur l'appareil, puis clic sur le meuble) :
 * - fait par le plan (un évier, un four, une plaque d'un meuble du linéaire) : son meuble et le meuble visé
 *   échangent leurs places sur le linéaire, la cuisine refaite — l'appareil, sa découpe et son caisson vont ensemble ;
 * - posé à la main : il glisse le long du mur jusqu'au milieu du meuble visé, sa découpe avec lui (appliance-follow.ts),
 *   et l'appareil posé à la main qui y était prend sa place d'avant.
 * Un autre mur : refusé, en disant pourquoi. Pur.
 */
import { kitchenPlanIn, kitchenRunOf, withKitchenBuilt } from "./kitchen-floor";
import { pieceItemOf } from "./kitchen-plan-add";
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { kitchenRuns, runAt } from "./kitchen-plan-shapes";
import { cabinetAxes } from "./kitchen-catalog";
import { findFeature } from "./operations";
import type { ApplianceFeature, CadDocument, Vec3 } from "./types";
import { placePoint } from "../features/room-runs";
import { isSpace } from "../features/kitchen-run-items";

export function withApplianceOn(doc: CadDocument, applianceId: string, targetFeature: string): CadDocument | string {
  const a = findFeature(doc, applianceId);
  if (a?.type !== "appliance") return "Choisissez un appareil.";
  const to = pieceItemOf(doc, targetFeature);
  if (!to) return "Cliquez un meuble du plan de cuisine, sur le même mur.";
  const plan = kitchenPlanIn(doc, to.plan)!;
  const items = plan.runs?.[to.run] ?? [];
  const { spots, u, wall, center } = runSpots(doc, to.plan, to.run)!;
  const spot = spots.find((p) => p.item.id === to.item);
  if (!spot) return "Ce meuble n'a pas de place sur le linéaire.";
  const made = new Set(Object.values(plan.made ?? {}).flat());
  // Made by the plan: the unit under it and the one clicked change places.
  if (kitchenRunOf(doc, applianceId)) {
    const under = made.has(applianceId) && (plan.made?.[to.run] ?? []).includes(applianceId) ? spots.find((p) => u(center(a)) >= p.at && u(center(a)) <= p.at + p.item.width) : undefined;
    if (!under) return `« ${a.name} » est sur un autre mur : sur ce mur-ci, faites-le avec la bande du linéaire.`;
    if (under.item.id === to.item) return `« ${a.name} » est déjà sur ce meuble.`;
    const [i, j] = [items.findIndex((x) => x.id === under.item.id), items.findIndex((x) => x.id === to.item)];
    const swapped = items.map((x, k) => (k === i ? items[j]! : k === j ? items[i]! : x));
    const built = withKitchenBuilt(doc, to.plan, { runs: { ...plan.runs, [to.run]: swapped } });
    return typeof built === "string" ? built : built.doc;
  }
  // Put by hand: along its wall, to the middle of the unit clicked.
  const { along } = cabinetAxes(a.rotation ?? 0);
  // Turned another way than the wall: not one of its appliances.
  if (Math.abs(along[0] * wall[0] + along[1] * wall[1]) < 0.99) return `« ${a.name} » n'est pas tourné le long de ce mur : déplacez-le avec Déplacer.`;
  const by = spot.at + spot.item.width / 2 - u(center(a));
  const d: Vec3 = [wall[0] * by, wall[1] * by, 0];
  if (Math.abs(by) < 0.5) return `« ${a.name} » est déjà sur ce meuble.`;
  // The appliance put by hand that was there, at the same height: it goes where this one was.
  const inSpot = (f: ApplianceFeature) => u(center(f)) >= spot.at && u(center(f)) <= spot.at + spot.item.width && f.origin[2] < a.origin[2] + a.height && f.origin[2] + f.height > a.origin[2];
  const there = doc.features.find((f): f is ApplianceFeature => f.type === "appliance" && f.id !== a.id && !made.has(f.id) && inSpot(f));
  const shift = (f: ApplianceFeature, k: number): ApplianceFeature => ({ ...f, origin: [f.origin[0] + d[0] * k, f.origin[1] + d[1] * k, f.origin[2]] });
  return { ...doc, features: doc.features.map((f) => (f.id === a.id ? shift(a, 1) : there && f.id === there.id ? shift(there, -1) : f)) };
}

/** The units of a run's base row (a caisson furnished there too), where they stand along it; and how far along it a point is. */
export function runSpots(doc: CadDocument, planId: string, runId: string) {
  const plan = kitchenPlanIn(doc, planId);
  const run = plan ? kitchenRuns(plan).find((r) => r.id === runId) : undefined;
  if (!plan || !run) return null;
  const fill = kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills[runId];
  const spots = [...(fill?.placed ?? []), ...(fill?.spaces ?? [])].filter((p) => p.row !== "wall" && (!isSpace(p.item) || p.item.furnished));
  const place = plan.place ?? { quarter: 0 as const, origin: [0, 0] as [number, number] };
  const at = (along: number): Vec3 => { const q = runAt(run, along, run.back); return placePoint(place, [q[0], q[1], 0]); };
  const [w0, w1] = [at(0), at(1)];
  const wall: Vec3 = [w1[0] - w0[0], w1[1] - w0[1], 0];
  /** How far along the run a point is (mm). */
  const u = (p: Vec3) => (p[0] - w0[0]) * wall[0] + (p[1] - w0[1]) * wall[1];
  /** How far off the run's line, across it (mm, either side). */
  const off = (p: Vec3) => Math.abs((p[0] - w0[0]) * wall[1] - (p[1] - w0[1]) * wall[0]);
  const center = (f: ApplianceFeature): Vec3 => {
    const { along, back } = cabinetAxes(f.rotation ?? 0);
    return [f.origin[0] + (along[0] * f.width) / 2 + (back[0] * f.depth) / 2, f.origin[1] + (along[1] * f.width) / 2 + (back[1] * f.depth) / 2, 0];
  };
  return { spots, at, u, off, wall, center, depth: plan.depth };
}
