/** La barre d'un plan de travail, d'une plinthe, d'un fileur posé : leurs réglages de ce mur, lus et changés depuis la pièce de la 3D. */
import { describe, expect, it } from "vitest";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { trimOf, withTrimSet } from "../../frontend/src/document/trim-settings";
import { createReferencePlate, type CadDocument } from "../../frontend/src/document/types";
import { FILLER, newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;

describe("barre des finitions", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "caissons en Répartition" : "meubles"} : épaisseur du plan, retrait et hauteur de la plinthe, largeur d'un fileur posé`, () => {
      const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I", kick: true });
      const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-1-porte", 400), id: "u1" }, { ...newItem([], FILLER, 50), id: "f1" }, { ...newItem([], "base-bas-1-porte", 400), id: "u2" }] } });
      if (typeof built === "string") throw new Error(built);
      const doc = built.doc;
      const named = (re: RegExp) => doc.features.find((f) => re.test(f.name))!.id;
      const top = trimOf(doc, named(/^Plan de travail/))!;
      expect([top.kind, top.run]).toEqual(["worktop", "A"]);
      const thick = withTrimSet(doc, top, "thickness", 60);
      if (typeof thick === "string") throw new Error(thick);
      expect(kitchenPlanIn(thick, made.id)!.worktopThickness).toBe(60);
      expect(withTrimSet(doc, top, "thickness", 500)).toMatch(/épaisseur/);
      const kick = trimOf(doc, named(/^Plinthe/))!;
      expect(kick.kind).toBe("kick");
      const back = withTrimSet(doc, kick, "back", 40);
      if (typeof back === "string") throw new Error(back);
      expect(kitchenPlanIn(back, made.id)!.kickSetback?.A).toBe(40);
      const off = withTrimSet(doc, kick, "off", true);
      if (typeof off === "string") throw new Error(off);
      expect(kitchenPlanIn(off, made.id)!.noKick?.A).toBe(true);
      const filler = trimOf(doc, named(/^Fileur posé/))!;
      expect([filler.kind, filler.item, filler.width]).toEqual(["filler", "f1", 50]);
      const wide = withTrimSet(doc, filler, "width", 80);
      if (typeof wide === "string") throw new Error(wide);
      expect(kitchenPlanIn(wide, made.id)!.runs!.A!.find((i) => i.id === "f1")!.width).toBe(80);
    });
  }
});
