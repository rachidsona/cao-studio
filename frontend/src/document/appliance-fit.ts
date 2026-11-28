/**
 * Un appareil qui ne tient plus dans son meuble (le meuble rétréci, un autre appareil mis dessus) : signalé sous
 * « À revoir » du linéaire, avec le modèle de la même famille qui tient dans cette largeur, à prendre d'un clic pour un
 * appareil posé à la main (un appareil fait par le plan suit son meuble : on change ce meuble sur la bande). Pur.
 */
import { runSpots } from "./appliance-swap";
import { cabinetAxes } from "./kitchen-catalog";
import { kitchenPlanIn } from "./kitchen-floor";
import type { ApplianceFeature, CadDocument } from "./types";
import { applianceDef, APPLIANCE_LIBRARY } from "../features/appliance-library";

/** Above the worktop or on the wall: not held by the width of the unit under it. */
const FREE = new Set(["tap", "small", "hood"]);
/** Beyond the units' depth, what still stands in front of the run (mm). */
const REACH = 100;

export interface Misfit {
  appliance: ApplianceFeature;
  unitWidth: number;
  /** Made by the plan: it follows its unit, changed on the strip. */
  planned: boolean;
  /** The model and size of its family that fits there: its own model when one of its sizes does, else the widest. */
  fit?: { model: string; name: string; size: [number, number, number] };
}

export function misfits(doc: CadDocument, planId: string, runId: string): Misfit[] {
  const plan = kitchenPlanIn(doc, planId);
  const at = runSpots(doc, planId, runId);
  if (!plan || !at) return [];
  const made = new Set(Object.values(plan.made ?? {}).flat());
  return doc.features.flatMap((f): Misfit[] => {
    if (f.type !== "appliance") return [];
    const def = applianceDef(f.model);
    if (!def || FREE.has(def.category)) return [];
    const c = at.u(at.center(f));
    const spot = at.spots.find((p) => c >= p.at && c <= p.at + p.item.width);
    // Not in front of this run (another wall, the middle of the room).
    if (!spot || at.off(at.center(f)) > at.depth + REACH) return [];
    if (f.width <= spot.item.width + 1) return [];
    const sizes = APPLIANCE_LIBRARY.filter((d) => d.category === def.category).flatMap((d) => d.sizes.filter((s) => s[0] <= spot.item.width + 1).map((size) => ({ model: d.id, name: d.name, size })));
    // Its own model first (a built-in stays built-in), then the widest.
    const fit = sizes.sort((x, y) => Number(y.model === f.model) - Number(x.model === f.model) || y.size[0] - x.size[0])[0];
    return [{ appliance: f, unitWidth: spot.item.width, planned: made.has(f.id), ...(fit ? { fit } : {}) }];
  });
}

/** The appliance made that model, of that size, its middle where it was. */
export function withApplianceModel(doc: CadDocument, m: Misfit): CadDocument | string {
  if (!m.fit || m.planned) return "Pas de modèle à prendre ici.";
  const [w, h, d] = m.fit.size;
  return { ...doc, features: doc.features.map((f) => {
    if (f.id !== m.appliance.id || f.type !== "appliance") return f;
    // Narrower by `by` along its width: its corner moves half of it, along its own axis.
    const by = (f.width - w) / 2;
    const { along } = cabinetAxes(f.rotation ?? 0);
    return { ...f, model: m.fit!.model, width: w, height: h, depth: d, origin: [f.origin[0] + along[0] * by, f.origin[1] + along[1] * by, f.origin[2]] } satisfies ApplianceFeature;
  }) };
}
