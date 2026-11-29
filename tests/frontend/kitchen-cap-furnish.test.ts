/** Un caisson de casquette du plan changé en caisson en Répartition : le plan ne le refait plus, le caisson est à sa place. */
import { describe, expect, it } from "vitest";
import { capUnitOf, withCabinetFurnished } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CabinetFeature, type CadDocument, type KitchenRunItem } from "../../frontend/src/document/types";
import { partitionOf } from "../../frontend/src/document/caisson-follow";
import { newItem } from "../../frontend/src/features/kitchen-run-items";
import { selectedHeld, selectedLoose } from "../../frontend/src/app/kitchen/held-drag";

describe("casquette en caisson de Répartition", () => {
  it("le caisson de casquette devient un caisson en Répartition à sa place ; le plan ne le refait plus, les autres restent", () => {
    const made = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3000, cap: "units" });
    let items: KitchenRunItem[] = [];
    for (const [m, w] of [["wall-haut-1-porte", 600], ["wall-haut-1-porte", 450]] as const) items = [...items, newItem(items, m, w)];
    const built = withKitchenBuilt(made.doc, made.id, { runs: { A: items } });
    if (typeof built === "string") throw new Error(built);
    const caps = (d: CadDocument) => d.features.filter((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith("Casquette"));
    expect(caps(built.doc)).toHaveLength(2);
    const cap = caps(built.doc)[0]!;
    expect(capUnitOf(built.doc, cap)?.key).toMatch(/^A:/);
    const done = withCabinetFurnished(built.doc, cap.id);
    if (typeof done === "string") throw new Error(done);
    expect(kitchenPlanIn(done.doc, made.id)!.capSkip).toEqual([capUnitOf(built.doc, cap)!.key]);
    expect(caps(done.doc).map((c) => c.name)).toEqual([caps(built.doc)[1]!.name]);
    const sketch = done.doc.features.find((f) => f.id === done.sketch)!;
    expect(sketch.name).toBe(`Caisson — ${cap.name}`);
    // Its sketch hidden, as those of the plan's other caissons: only its panels are seen.
    expect(sketch.type === "sketch" && sketch.hidden).toBe(true);
    const record = sketch.type === "sketch" ? partitionOf(sketch) : undefined;
    expect(record?.step.input).toMatchObject({ length: cap.width, height: cap.height });
    // Chosen in the 3D: a caisson alone (no plan holds its room), with its bar of its own.
    const panel = done.doc.features.find((f) => f.type === "extrude" && f.sketch === done.sketch)!.id;
    expect(selectedLoose(done.doc, [panel])?.id).toBe(done.sketch);
    expect(selectedHeld(done.doc, [panel])).toBeNull();
    // Not a casquette: unchanged path (no plan cap involved).
    expect(capUnitOf(built.doc, { ...cap, id: "nope" } as CabinetFeature)).toBeNull();
  });
});
