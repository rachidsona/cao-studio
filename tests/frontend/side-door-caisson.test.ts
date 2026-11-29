/** Une porte de côté sur un caisson en Répartition d'une cuisine : il redevient son meuble, avec cette porte, et le reste. */
import { describe, expect, it } from "vitest";
import { withCabinetFurnished, withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { withCaissonUnfurnished } from "../../frontend/src/document/caisson-unit";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CabinetFeature, type CadDocument } from "../../frontend/src/document/types";

describe("porte de côté d'un caisson en Répartition", () => {
  it("à gauche : le meuble d'origine revient avec sa porte de côté, et la cuisine refaite « en caissons » le laisse ainsi", () => {
    const plan = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 2400, asCaissons: true });
    const built = withKitchenBuilt(plan.doc, plan.id, { runs: { A: [{ id: "k1", model: "tall-colonne-garde-manger", width: 400 }] } });
    if (typeof built === "string") throw new Error(built);
    const cabinet = built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    const furnished = withCabinetFurnished(built.doc, cabinet.id);
    if (typeof furnished === "string") throw new Error(furnished);
    const opened = withCaissonUnfurnished(furnished.doc, furnished.sketch, { sideDoor: "left" });
    if (typeof opened === "string") throw new Error(opened);
    const again = withCaissonsPlaced(opened.doc, plan.id).doc;
    expect(kitchenPlanIn(again, plan.id)!.runs!.A![0]).toMatchObject({ model: "tall-colonne-garde-manger", sideDoor: "left" });
    expect(again.features.filter((f): f is CabinetFeature => f.type === "cabinet").map((c) => c.open)).toEqual(["left"]);
    expect(again.features.filter((f) => f.type === "fronts")).toHaveLength(2);
  });
});
