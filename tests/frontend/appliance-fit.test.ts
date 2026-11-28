/** Un appareil posé à la main trop large pour son meuble : signalé avec le modèle de sa famille qui tient, à prendre — sur des meubles et des caissons en Répartition. */
import { describe, expect, it } from "vitest";
import { misfits, withApplianceModel } from "../../frontend/src/document/appliance-fit";
import { runSpots } from "../../frontend/src/document/appliance-swap";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type ApplianceFeature, type CadDocument } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;

describe("appareil qui ne tient plus", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "caisson en Répartition" : "meuble"} de 45 cm sous un lave-vaisselle de 60 : signalé, le 45 cm proposé et pris`, () => {
      const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I" });
      const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-1-porte", 600), id: "u1" }, { ...newItem([], "base-bas-1-porte", 450), id: "u2" }] } });
      if (typeof built === "string") throw new Error(built);
      let doc = asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc;
      const at = runSpots(doc, made.id, "A")!;
      const spot = at.spots.find((p) => p.item.id === "u2")!;
      const p = at.at(spot.at + spot.item.width / 2 - 299);
      const dw: ApplianceFeature = { id: "dw1", type: "appliance", name: "Lave-vaisselle", model: "dishwasher-builtin", origin: [p[0], p[1] + 10, 100], width: 598, height: 815, depth: 550, finish: "inox" };
      doc = { ...doc, features: [...doc.features, dw] };
      const [m] = misfits(doc, made.id, "A");
      expect([m?.appliance.id, m?.unitWidth, m?.planned, m?.fit?.size[0]]).toEqual(["dw1", 450, false, 448]);
      const taken = withApplianceModel(doc, m!);
      if (typeof taken === "string") throw new Error(taken);
      expect(misfits(taken, made.id, "A")).toEqual([]);
    });
  }
});
