/** Échanger deux meubles, en insérer un entre deux (Ctrl), le passer sur le mur d'à côté — meubles et caissons en Répartition. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument, type SketchFeature } from "../../frontend/src/document/types";
import { withUnitInserted, withUnitsSwapped, withUnitToNextWall } from "../../frontend/src/document/unit-moves";
import { isSpace, newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;
function kitchen(asCaissons: boolean) {
  const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "L-left" });
  const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-1-porte", 400), id: "u1" }, { ...newItem([], "base-bas-1-porte", 600), id: "u2" }, { ...newItem([], "base-bas-2-portes", 800), id: "u3" }], B: [] } });
  if (typeof built === "string") throw new Error(built);
  return { doc: asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc, plan: made.id };
}
const units = (doc: CadDocument, plan: string, run: string) => (kitchenPlanIn(doc, plan)!.runs![run] ?? []).filter((i) => !isSpace(i) || i.furnished).map((i) => i.id);
const at = (plan: string, item: string, run = "A") => ({ plan, run, item });

describe("gestes d'un meuble dans la 3D", () => {
  for (const asCaissons of [false, true]) {
    const kind = asCaissons ? "caissons en Répartition" : "meubles";
    it(`${kind} : deux meubles échangent leurs places`, () => {
      const { doc, plan } = kitchen(asCaissons);
      const swapped = withUnitsSwapped(doc, at(plan, "u1"), at(plan, "u3"));
      if (typeof swapped === "string") throw new Error(swapped);
      expect(units(swapped, plan, "A")).toEqual(["u3", "u2", "u1"]);
      if (asCaissons) {
        // The caisson went with its unit: the first caisson's sketch moved along its wall.
        const s = (d: CadDocument) => d.features.find((f): f is SketchFeature => f.id === kitchenPlanIn(d, plan)!.runs!.A!.find((i) => i.id === "u1")!.furnished)!;
        expect(Math.hypot(...s(swapped).frame!.origin.map((v, k) => v - s(doc).frame!.origin[k]!))).toBeGreaterThan(1000);
      }
    });
    it(`${kind} : inséré avant un autre, ceux d'après s'écartent`, () => {
      const { doc, plan } = kitchen(asCaissons);
      const moved = withUnitInserted(doc, at(plan, "u3"), "u1");
      if (typeof moved === "string") throw new Error(moved);
      expect(units(moved, plan, "A")).toEqual(["u3", "u1", "u2"]);
    });
    it(`${kind} : passé sur le mur d'à côté, contre l'angle, sa place laissée libre`, () => {
      const { doc, plan } = kitchen(asCaissons);
      const moved = withUnitToNextWall(doc, at(plan, "u1"), "left");
      if (typeof moved === "string") throw new Error(moved);
      expect(units(moved, plan, "A")).toEqual(["u2", "u3"]);
      expect(units(moved, plan, "B")).toEqual(["u1"]);
      expect(withUnitToNextWall(doc, at(plan, "u3"), "right")).toMatch(/Pas d'autre mur/);
    });
  }
});
