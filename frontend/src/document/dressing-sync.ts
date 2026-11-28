/**
 * Le Plan de dressing et la 3D restent d'accord : la Répartition d'une zone et ses surmeubles tiennent à leur place.
 * Déplacés dans la 3D (Déplacer, Coller par face, Pousser, Aligner), ou leur longueur ou leur hauteur changée hors du
 * plan (Prolonger élément, l'outil Répartition), ils sont refaits à leur place et à leurs cotes, avec les planches qui
 * tiennent à la zone (côté et porte d'angle, fileur, dessus, coulissantes) — tout de suite, dans la même annulation,
 * et non au réglage suivant du plan. Ce qu'on y a mis (étagères, cloisons, penderies, tiroirs, portes) reste. Pur.
 */
import { findFeature } from "./operations";
import { planIn, withPlanChanged } from "./plan-layout";
import type { CadDocument, SketchFeature } from "./types";
import { isPartition } from "../sketcher/partition-history";

/** Where a zone's sketch stands and how long and high its Répartition is. */
function standing(sketch: SketchFeature): string {
  const step = (sketch.offsets ?? []).find(isPartition)?.step;
  const input = step?.kind === "partition" ? step.input : undefined;
  return JSON.stringify([sketch.plane, sketch.offset, sketch.shift ?? null, sketch.frame ?? null, input?.length ?? null, input?.height ?? null]);
}

/** `next` with the zones of each dressing plan moved or resized in the 3D since `prev` put back as the plan has them (none: `next` itself). */
export function syncDressingPlans(prev: CadDocument, next: CadDocument): CadDocument {
  let doc = next;
  for (const f of next.features) {
    if (f.type !== "sketch" || !f.dressingPlan?.made) continue;
    const plan = planIn(doc, f.id);
    const before = findFeature(prev, f.id);
    // The plan itself changed: it places its zones as it changes (plan-layout.ts).
    if (!plan || before?.type !== "sketch" || JSON.stringify(before.dressingPlan) !== JSON.stringify(f.dressingPlan)) continue;
    const moved = [...Object.values(plan.made ?? {}), ...Object.values(plan.tops ?? {})].some((id) => {
      const [was, now] = [findFeature(prev, id), findFeature(doc, id)];
      return was?.type === "sketch" && now?.type === "sketch" && standing(was) !== standing(now);
    });
    if (!moved) continue;
    const made = withPlanChanged(doc, f.id, plan);
    if (typeof made !== "string") doc = made.doc;
  }
  return doc;
}
