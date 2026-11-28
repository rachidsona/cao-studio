/** Les joints des tiroirs de deux voisins presque alignés sont signalés, puis alignés — sur des meubles et des caissons en Répartition. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { brokenJoints, drawersOf, runDrawers, withDrawersAs, withJointMoved } from "../../frontend/src/document/front-joints";
import { withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;

describe("joints des tiroirs", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "caissons en Répartition" : "meubles"} : un voisin décalé de quelques mm est signalé, puis aligné`, () => {
      const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I" });
      const model = "base-bas-2-tiroirs-et-casserolier";
      const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], model, 600), id: "u1" }, { ...newItem([], model, 600), id: "u2" }] } });
      if (typeof built === "string") throw new Error(built);
      let doc = asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc;
      const [a, b] = runDrawers(doc, made.id, "A");
      expect([a?.item, b?.item, a?.drawers]).toEqual(["u1", "u2", 3]);
      expect(brokenJoints([a!, b!])).toEqual([]);
      // u2's drawers shared a little otherwise: its joints off by some mm.
      doc = { ...doc, features: doc.features.map((f) => (f.id !== b!.feature ? f : f.type === "niche" ? { ...f, shares: [1, 1.1, 2] } : f.type === "fronts" ? { ...f, drawerShares: [1, 1.1, 2] } : f)) };
      const [a2, b2] = runDrawers(doc, made.id, "A");
      const broken = brokenJoints([a2!, b2!]);
      expect(broken.length).toBe(1);
      expect(broken[0]!.off).toBeGreaterThan(1);
      expect(broken[0]!.off).toBeLessThan(30);
      const aligned = withDrawersAs(doc, a2!, b2!);
      if (typeof aligned === "string") throw new Error(aligned);
      expect(brokenJoints(runDrawers(aligned, made.id, "A"))).toEqual([]);
    });
  }
});

describe("joint tiré", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "caisson en Répartition" : "meuble"} : le joint sous la première façade monté de 20 mm, les deux façades autour changent, la dernière reste`, () => {
      const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I" });
      const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-2-tiroirs-et-casserolier", 600), id: "u1" }] } });
      if (typeof built === "string") throw new Error(built);
      const doc = asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc;
      const [u] = runDrawers(doc, made.id, "A");
      const d = drawersOf(doc, u!.feature)!;
      const z = (d.fronts[0]![0] + d.fronts[1]![1]) / 2;
      const moved = withJointMoved(doc, d.feature, 0, z + 20);
      if (typeof moved === "string") throw new Error(moved);
      const h = (x: [number, number]) => x[1] - x[0];
      const e = drawersOf(moved, d.feature)!;
      expect(h(e.fronts[0]!)).toBeCloseTo(h(d.fronts[0]!) - 20, 0);
      expect(h(e.fronts[1]!)).toBeCloseTo(h(d.fronts[1]!) + 20, 0);
      expect(h(e.fronts[2]!)).toBeCloseTo(h(d.fronts[2]!), 0);
      expect(withJointMoved(doc, d.feature, 0, z + 1000)).toMatch(/ne descend pas/);
    });
  }
});
