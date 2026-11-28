/**
 * Le verrou : une pièce ou un meuble verrouillé ne bouge plus. Déplacer, Coller par face, Aligner, Tourner, Déformer,
 * Étirer, Miroir, Réseau, la suppression, la bande du linéaire (largeur, place, Resserrer) et la cuisine refaite qui le
 * pousserait sont refusés, en le nommant, jusqu'à ce qu'on le déverrouille (clic droit). Un meuble d'un plan de cuisine
 * garde son verrou sur son meuble du linéaire (`locked`) : refait, il reste verrouillé ; une autre pièce, par son
 * opération (`doc.locked`).
 */
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenPlanIn } from "./kitchen-floor";
import { pieceItemOf, type PlanItem } from "./kitchen-plan-add";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { bodyOrigin, findFeature } from "./operations";
import { featureInputs, featureOfBody, type CadDocument, type Feature, type KitchenFloorPlan, type KitchenRunItem } from "./types";

/** The gestures that move, turn, resize or copy a body. */
const GESTURES = new Set<Feature["type"]>(["move", "align", "rotate", "modifier", "stretch", "mirror", "array"]);

/** What a body is locked by: its unit of a kitchen plan, or its feature; with the name said. */
export function lockOf(doc: CadDocument, bodyId: string): { held: PlanItem | null; feature: string; name: string } {
  const feature = featureOfBody(bodyOrigin(doc, bodyId));
  const held = pieceItemOf(doc, feature);
  const item = held ? itemOf(doc, held) : undefined;
  const sketch = item?.furnished ? findFeature(doc, item.furnished) : undefined;
  return { held, feature, name: sketch?.name ?? findFeature(doc, feature)?.name ?? "Pièce" };
}

const itemOf = (doc: CadDocument, held: PlanItem): KitchenRunItem | undefined => kitchenPlanIn(doc, held.plan)?.runs?.[held.run]?.find((i) => i.id === held.item);

export function isLocked(doc: CadDocument, bodyId: string): boolean {
  const { held, feature } = lockOf(doc, bodyId);
  return held ? !!itemOf(doc, held)?.locked : !!doc.locked?.includes(feature);
}

/** The document with that body's lock put on, or taken off. */
export function withLockToggled(doc: CadDocument, bodyId: string): CadDocument {
  const { held, feature } = lockOf(doc, bodyId);
  if (held) {
    return { ...doc, features: doc.features.map((f) => {
      if (f.id !== held.plan || f.type !== "sketch" || !f.kitchenPlan) return f;
      const runs = f.kitchenPlan.runs ?? {};
      const items = (runs[held.run] ?? []).map((i) => (i.id === held.item ? withItemLock(i) : i));
      return { ...f, kitchenPlan: { ...f.kitchenPlan, runs: { ...runs, [held.run]: items } } };
    }) };
  }
  const locked = doc.locked?.includes(feature) ? doc.locked.filter((k) => k !== feature) : [...(doc.locked ?? []), feature];
  const { locked: _, ...rest } = doc;
  return locked.length ? { ...rest, locked } : rest;
}

/** A unit of a run with its lock put on, or taken off. */
export function withItemLock(item: KitchenRunItem): KitchenRunItem {
  const { locked, ...rest } = item;
  return locked ? rest : { ...rest, locked: true };
}

/** Where each unit of a plan stands: its run, its place along it, its sizes. */
function standings(plan: KitchenFloorPlan | undefined, doc: CadDocument): Map<string, string> {
  const out = new Map<string, string>();
  if (!plan) return out;
  for (const [run, fill] of Object.entries(kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills)) {
    for (const p of [...fill.placed, ...fill.spaces]) out.set(`${run}/${p.item.id}`, JSON.stringify([Math.round(p.at), p.item.width, p.item.depth, p.item.height]));
  }
  return out;
}

/** Why the change is refused: a locked piece or unit it moves, resizes or deletes; null when it leaves them as they were. */
export function lockRefusal(prev: CadDocument, next: CadDocument): string | null {
  const before = new Map(prev.features.map((f) => [f.id, f]));
  const after = new Map(next.features.map((f) => [f.id, f]));
  const fresh = next.features.filter((f) => GESTURES.has(f.type) && JSON.stringify(before.get(f.id)) !== JSON.stringify(f));
  const moves = (mine: Set<string>) => fresh.some((f) => [...featureInputs(f), ...("targets" in f && Array.isArray(f.targets) ? f.targets : [])].some((id) => mine.has(featureOfBody(id))));
  const say = (name: string | undefined) => `« ${name ?? "Pièce"} » est verrouillé : déverrouillez-le (clic droit → Déverrouiller) pour le changer.`;
  for (const id of prev.locked ?? []) {
    const was = before.get(id), now = after.get(id);
    if (was && (!now || placement(was) !== placement(now) || moves(new Set([id])))) return say(was.name);
  }
  for (const p of prev.features) {
    if (p.type !== "sketch" || !p.kitchenPlan) continue;
    const locked = Object.entries(p.kitchenPlan.runs ?? {}).flatMap(([run, items]) => items.filter((i) => i.locked).map((item) => ({ run, item })));
    if (!locked.length) continue;
    const nextPlan = after.get(p.id);
    const [a, b] = [standings(p.kitchenPlan, prev), standings(nextPlan?.type === "sketch" ? nextPlan.kitchenPlan : undefined, next)];
    for (const { run, item } of locked) {
      const mine = new Set(prev.features.filter((f) => { const h = pieceItemOf(prev, f.id); return h?.plan === p.id && h.run === run && h.item === item.id; }).map((f) => f.id));
      const name = item.furnished ? before.get(item.furnished)?.name : [...mine].map((id) => before.get(id)).find((f) => f?.type === "cabinet")?.name;
      if (a.has(`${run}/${item.id}`) && a.get(`${run}/${item.id}`) !== b.get(`${run}/${item.id}`)) return say(name);
      if (moves(mine)) return say(name);
      // Its caisson in Répartition, pushed by Déplacer or Coller par face (they write its sketch's shift).
      const [was, now] = [item.furnished ? before.get(item.furnished) : undefined, item.furnished ? after.get(item.furnished) : undefined];
      if (was?.type === "sketch" && JSON.stringify(was.shift) !== JSON.stringify(now?.type === "sketch" ? now.shift : null)) return say(name);
    }
  }
  return null;
}

/** Where a feature puts what it makes: what a move of it changes. */
const placement = (f: Feature): string => JSON.stringify([(f as { origin?: unknown }).origin, (f as { frame?: unknown }).frame, (f as { shift?: unknown }).shift, (f as { offset?: unknown }).offset]);
