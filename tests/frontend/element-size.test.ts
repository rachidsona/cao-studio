/** Une cote hors tout d'un élément tapée : un caisson en Répartition d'un plan prend sa largeur et sa profondeur, par la différence. */
import { describe, expect, it } from "vitest";
import { elementSized } from "../../frontend/src/app/element-size";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { caissonSizes } from "../../frontend/src/document/caisson-unit";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument, type KitchenRunItem } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

describe("cote de l'élément tapée", () => {
  const made = withKitchenPlan({ ...createReferencePlate(), features: [] }, { ...KITCHEN_PLAN, model: "I", lengthA: 3000, asCaissons: true });
  const items: KitchenRunItem[] = [newItem([], "base-bas-1-porte", 600)];
  const built = withKitchenBuilt(made.doc, made.id, { runs: { A: items } });
  if (typeof built === "string") throw new Error(built);
  const doc = withCaissonsPlaced(built.doc, made.id).doc;
  const sketch = kitchenPlanIn(doc, made.id)!.runs!.A![0]!.furnished!;
  const key = `sketch:${sketch}`;
  const body = doc.features.find((f) => f.type === "extrude" && f.sketch === sketch)!.id;

  it("sa largeur : sa place dans le linéaire, de la différence tapée", () => {
    const next = elementSized(doc, key, body, 0, 600, 650) as CadDocument;
    expect(typeof next).not.toBe("string");
    expect(kitchenPlanIn(next, made.id)!.runs!.A![0]!.width).toBe(650);
  });

  it("sa profondeur : de la différence (ses portes ne comptent pas en plus) ; sa hauteur en bas, refusée", () => {
    const was = caissonSizes(doc, sketch)!.depth;
    // The box measured with its doors, 20 mm deeper than the caisson: 50 less typed, 50 less made.
    const next = elementSized(doc, key, body, 1, was + 20, was + 20 - 50) as CadDocument;
    expect(caissonSizes(next, sketch)!.depth).toBe(was - 50);
    expect(elementSized(doc, key, body, 2, 870, 800)).toMatch(/plan de travail/);
  });
});
