/**
 * Le jeu des façades d'un Plan de cuisine (« Jeu entre façades », « Jeu dessus »… : `frontLook`) suivi par les caissons
 * en Répartition déjà posés dans ses linéaires : les portes de leur Répartition et leurs tiroirs prennent ce jeu quand la
 * cuisine est refaite. Seulement quand le plan donne un jeu : sinon chaque caisson garde le sien. Pur.
 */
import { partitionOf } from "./caisson-follow";
import { kitchenPlanIn } from "./kitchen-floor";
import { updateFeature } from "./operations";
import { syncPartitionDoors } from "./partition-doors";
import type { OffsetRecord } from "./sketch";
import type { CadDocument, NicheFeature } from "./types";

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The plan `planId`'s gaps given to the doors and drawers of the caissons held in its runs. */
export function withFrontLookOnCaissons(base: CadDocument, planId: string): CadDocument {
  const plan = kitchenPlanIn(base, planId);
  const look = plan?.frontLook;
  if (!plan || !look || (look.gap === undefined && !look.edges)) return base;
  const gap = look.gap ?? 3;
  const edges = look.edges;
  const sketches = Object.values(plan.runs ?? {}).flat().flatMap((i) => (i.furnished ? [i.furnished] : []));
  let doc = base;
  for (const id of sketches) {
    const sketch = doc.features.find((f) => f.id === id);
    const record = sketch?.type === "sketch" ? partitionOf(sketch) : undefined;
    const doors = record?.step.doors;
    if (record && doors && !(doors.gap === gap && same(doors.edges, edges))) {
      const { edges: _old, ...rest } = doors;
      const step = { ...record.step, doors: { ...rest, gap, ...(edges ? { edges } : {}) } };
      doc = updateFeature(doc, id, (f) => (f.type === "sketch" ? { ...f, offsets: (f.offsets ?? []).map((r) => (r.id === record.id ? ({ ...r, step } as OffsetRecord) : r)) } : f));
      doc = syncPartitionDoors(doc, id);
    }
    // Its drawers: in front, a gap counts twice its edge's room (features/niche-parts.ts drawerFronts).
    const twice = (mm: number | undefined) => (mm === undefined ? gap : mm * 2);
    const want = { gap: twice(edges?.top), bottomGap: twice(edges?.bottom), betweenGap: gap, sideGap: twice(edges?.left ?? edges?.right) };
    for (const f of doc.features.filter((x): x is NicheFeature => x.type === "niche" && x.sketch === id && x.fill === "drawers" && x.mount !== "inset")) {
      if (Object.entries(want).every(([k, v]) => f[k as keyof NicheFeature] === v)) continue;
      doc = updateFeature(doc, f.id, (x) => ({ ...x, ...want }));
    }
  }
  return doc;
}
