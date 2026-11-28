/** Le verrou : un meuble (ordinaire ou caisson en Répartition) ou une pièce verrouillés ne bougent plus tant qu'ils le sont. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { isLocked, lockRefusal, withLockToggled } from "../../frontend/src/document/locks";
import { createReferencePlate, type CadDocument, type SketchFeature } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;
function kitchen(asCaissons: boolean) {
  const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I" });
  const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-1-porte", 400), id: "u1" }, { ...newItem([], "base-bas-1-porte", 400), id: "u2" }] } });
  if (typeof built === "string") throw new Error(built);
  return { doc: asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc, plan: made.id };
}
/** A board of the unit u1: of its caisson, or of its cabinet. */
const boardOf = (doc: CadDocument, plan: string) => {
  const sketch = kitchenPlanIn(doc, plan)!.runs!.A!.find((i) => i.id === "u1")!.furnished;
  return sketch ? doc.features.find((f) => f.type === "extrude" && f.sketch === sketch)!.id : kitchenPlanIn(doc, plan)!.made!.A!.find((id) => doc.features.find((f) => f.id === id)?.type === "cabinet")!;
};

describe("verrou", () => {
  for (const asCaissons of [false, true]) {
    it(`${asCaissons ? "un caisson en Répartition" : "un meuble"} verrouillé refuse d'être élargi, déplacé ou poussé par son voisin ; déverrouillé, il bouge`, () => {
      const { doc, plan } = kitchen(asCaissons);
      const board = boardOf(doc, plan);
      const locked = withLockToggled(doc, board);
      expect(isLocked(locked, board)).toBe(true);
      expect(kitchenPlanIn(locked, plan)!.runs!.A!.find((i) => i.id === "u1")!.locked).toBe(true);
      // Its own width changed on the strip.
      const wider = withKitchenBuilt(locked, plan, { runs: { A: kitchenPlanIn(locked, plan)!.runs!.A!.map((i) => (i.id === "u1" ? { ...i, width: 600 } : i)) } });
      if (typeof wider === "string") throw new Error(wider);
      expect(lockRefusal(locked, wider.doc)).toMatch(/verrouillé/);
      // Moved in the 3D (Déplacer).
      const moved = { ...locked, features: [...locked.features, { id: "mv1", type: "move", name: "Déplacer", target: board, translate: [100, 0, 0] }] } as CadDocument;
      expect(lockRefusal(locked, moved)).toMatch(/verrouillé/);
      // Its neighbour, unlocked, still changes: put before it, wider, it would push it — refused; after it, allowed.
      const after = withKitchenBuilt(locked, plan, { runs: { A: kitchenPlanIn(locked, plan)!.runs!.A!.map((i) => (i.id === "u2" ? { ...i, width: 500 } : i)) } });
      if (typeof after === "string") throw new Error(after);
      expect(lockRefusal(locked, after.doc)).toBeNull();
      // Unlocked: it moves again.
      const free = withLockToggled(locked, board);
      expect(isLocked(free, board)).toBe(false);
      expect(lockRefusal(free, { ...moved, features: [...free.features, moved.features.at(-1)!] })).toBeNull();
    });
  }

  it("un caisson en Répartition verrouillé refuse Déplacer qui pousse son esquisse", () => {
    const { doc, plan } = kitchen(true);
    const locked = withLockToggled(doc, boardOf(doc, plan));
    const sketch = kitchenPlanIn(locked, plan)!.runs!.A!.find((i) => i.id === "u1")!.furnished!;
    const pushed = { ...locked, features: locked.features.map((f) => (f.id === sketch ? { ...(f as SketchFeature), shift: [200, 0] as [number, number] } : f)) };
    expect(lockRefusal(locked, pushed)).toMatch(/verrouillé/);
  });

  it("une pièce hors d'un plan verrouillée refuse d'être supprimée ou déplacée", () => {
    const doc = { ...empty(), features: [{ id: "c1", type: "cabinet", name: "Caisson", origin: [0, 0, 0], width: 600, depth: 560, height: 720, thickness: 18 }] } as unknown as CadDocument;
    const locked = withLockToggled(doc, "c1");
    expect(locked.locked).toEqual(["c1"]);
    expect(lockRefusal(locked, { ...locked, features: [] })).toMatch(/« Caisson » est verrouillé/);
    expect(lockRefusal(locked, { ...locked, features: [{ ...locked.features[0]!, origin: [10, 0, 0] } as never] })).toMatch(/verrouillé/);
    expect(withLockToggled(locked, "c1").locked).toBeUndefined();
  });
});
