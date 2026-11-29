/** « Caissons en Répartition » : chaque meuble posé par le plan devient un caisson du dressing, à sa place. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument, type KitchenRunItem } from "../../frontend/src/document/types";
import { entryItem, newItem } from "../../frontend/src/features/kitchen-run-items";
import { caissonEntry } from "../../frontend/src/document/caisson-spec";
import { withSurroundKept } from "../../frontend/src/document/caisson-unit";

const kitchen = (asCaissons: boolean) => {
  const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, asCaissons, runs: {}, made: {} });
  let items: KitchenRunItem[] = [];
  for (const [m, w] of [["base-bas-2-portes", 800], ["base-bas-1-porte", 600], ["wall-haut-1-porte", 600], ["app-fridge-surround", 968]] as const) items = [...items, newItem(items, m, w)];
  const built = withKitchenBuilt(base.doc, base.id, { runs: { A: items } });
  if (typeof built === "string") throw new Error(built);
  return { doc: withCaissonsPlaced(built.doc, base.id).doc, id: base.id };
};

describe("caissons en Répartition", () => {
  it("cochée : chaque meuble devient un caisson du dressing, sa place gardée — l'habillage aussi, ses côtés et son réfrigérateur restant ; le plan de travail suit", () => {
    const { doc, id } = kitchen(true);
    const runs = kitchenPlanIn(doc, id)!.runs!.A!;
    expect(runs.filter((i) => i.furnished).map((i) => i.from)).toEqual(["base-bas-2-portes", "base-bas-1-porte", "wall-haut-1-porte", "app-fridge-surround"]);
    // No cabinet left; four Répartitions stand in their places, the surround's sides and fridge round the last.
    expect(doc.features.filter((f) => f.type === "cabinet").length).toBe(0);
    expect(doc.features.filter((f) => f.type === "sketch" && f.name.startsWith("Caisson —")).length).toBe(4);
    expect(doc.features.filter((f) => f.name.startsWith("Côté gauche habillage") || (f.type === "appliance" && f.model === "fridge-american")).length).toBe(2);
    expect(doc.features.some((f) => f.type === "extrude" && f.name.startsWith("Plan de travail"))).toBe(true);
  });

  it("décochée : les meubles restent des caissons simples", () => {
    const { doc } = kitchen(false);
    expect(doc.features.filter((f) => f.type === "cabinet").length).toBe(4);
  });
});

describe("habillage gardé dans Mes meubles", () => {
  it("son caisson gardé garde l'habillage entier (côtés, largeur, hauteurs) ; reposé dans un autre plan, c'est de nouveau un habillage, son caisson aménagé", () => {
    const { doc, id } = kitchen(true);
    const room = kitchenPlanIn(doc, id)!.runs!.A!.find((i) => i.from === "app-fridge-surround")!;
    const caisson = caissonEntry(doc, room.furnished!, "Mon habillage");
    if (typeof caisson === "string") throw new Error(caisson);
    const entry = withSurroundKept(doc, room.furnished!, caisson);
    expect(entry).toMatchObject({ name: "Mon habillage", kind: "tall", width: 968, surround: {} });
    expect(entry.caisson).toBeDefined();
    // In another project: the surround again, its sides and fridge round its caisson furnished as it was.
    const other = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3000, asCaissons: true, runs: {}, made: {} });
    const item = entryItem([], { ...entry, surround: { ...entry.surround, height: 2200 } });
    expect(item).toMatchObject({ model: "app-fridge-surround", width: 968, height: 2200 });
    const built = withKitchenBuilt(other.doc, other.id, { runs: { A: [item] } });
    if (typeof built === "string") throw new Error(built);
    const placed = withCaissonsPlaced(built.doc, other.id);
    expect(placed.problems).toEqual([]);
    const after = kitchenPlanIn(placed.doc, other.id)!.runs!.A!;
    expect(after).toMatchObject([{ furnished: expect.any(String), from: "app-fridge-surround", height: 2200 }]);
    expect(placed.doc.features.filter((f) => f.name.startsWith("Côté gauche habillage") || (f.type === "appliance" && f.model === "fridge-american")).length).toBe(2);
    expect(placed.doc.features.find((f) => f.id === after[0]!.furnished)?.name).toMatch(/Mon habillage/);
  });
});
