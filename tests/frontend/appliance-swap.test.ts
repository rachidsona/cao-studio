/** Mettre un appareil sur un autre meuble de son mur : l'évier du plan change de place avec le meuble visé — sur des meubles et des caissons en Répartition. */
import { describe, expect, it } from "vitest";
import { withApplianceOn } from "../../frontend/src/document/appliance-swap";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { pieceItemOf } from "../../frontend/src/document/kitchen-plan-add";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type ApplianceFeature, type CadDocument } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;

describe("appareil sur un autre meuble", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "caissons en Répartition" : "meubles"} : l'évier et le meuble visé échangent leurs places`, () => {
      const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I", appliances: true });
      const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "app-sink", 600), id: "s1" }, { ...newItem([], "base-bas-1-porte", 400), id: "u1" }, { ...newItem([], "base-bas-1-porte", 600), id: "u2" }] } });
      if (typeof built === "string") throw new Error(built);
      const doc = asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc;
      const sink = doc.features.find((f): f is ApplianceFeature => f.type === "appliance" && /Évier/.test(f.name))!;
      // A piece of the unit u2: its cabinet, or a board of its caisson.
      const u2 = kitchenPlanIn(doc, made.id)!.runs!.A!.find((i) => i.id === "u2")!;
      const target = u2.furnished ? doc.features.find((f) => f.type === "extrude" && f.sketch === u2.furnished)!.id : doc.features.find((f) => f.type === "cabinet" && pieceItemOf(doc, f.id)?.item === "u2")!.id;
      const moved = withApplianceOn(doc, sink.id, target);
      if (typeof moved === "string") throw new Error(moved);
      expect(kitchenPlanIn(moved, made.id)!.runs!.A!.map((i) => i.id)).toEqual(["u2", "u1", "s1"]);
      const now = moved.features.find((f): f is ApplianceFeature => f.type === "appliance" && /Évier/.test(f.name))!;
      expect(Math.hypot(now.origin[0] - sink.origin[0], now.origin[1] - sink.origin[1])).toBeGreaterThan(500);
      expect(withApplianceOn(moved, now.id, moved.features.find((f) => f.type === "appliance" && f.id === now.id)!.id)).toMatch(/meuble du plan/);
    });
  }
});
