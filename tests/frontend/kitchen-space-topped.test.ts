/** Une place libre du bas « Plan dessus » : le plan de travail et la crédence passent au-dessus, comme sur un meuble. */
import { describe, expect, it } from "vitest";
import { kitchenPlanIn, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { kitchenFromPlan } from "../../frontend/src/document/kitchen-plan-build";
import { kitchenRoomInfo } from "../../frontend/src/document/kitchen-plan-room";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument, type KitchenRunItem } from "../../frontend/src/document/types";
import { heldModel } from "../../frontend/src/document/caisson-unit";

const pieces = (topped: boolean, extra: Partial<KitchenRunItem> = {}) => {
  const space: KitchenRunItem = { id: "s1", model: "space", width: 650, ...(topped ? { topped: true as const } : {}), ...extra };
  const runs = { A: [{ id: "i1", model: "base-bas-1-porte", width: 600 }, space, { id: "i2", model: "base-bas-1-porte", width: 600 }] };
  const made = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, splashback: true, runs, made: {} });
  // As written (kitchenPlanIn would free a room whose caisson « sk9 » is not in the document).
  const raw = made.doc.features.find((f) => f.id === made.id);
  const plan = extra.furnished && raw?.type === "sketch" ? { ...KITCHEN_PLAN, ...raw.kitchenPlan! } : kitchenPlanIn(made.doc, made.id)!;
  return kitchenFromPlan(plan, kitchenRoomInfo(made.doc, plan)).boxes;
};
const along = (b: { from: number[]; to: number[] }) => Math.abs(b.to[0]! - b.from[0]!);

describe("place libre « Plan dessus »", () => {
  it("le plan de travail et la crédence passent d'un seul tenant au-dessus de la place, sinon ils s'arrêtent", () => {
    const off = pieces(false).filter((b) => b.kind === "worktop");
    const on = pieces(true).filter((b) => b.kind === "worktop");
    expect(off).toHaveLength(2);
    expect(on).toHaveLength(1);
    expect(along(on[0]!)).toBeGreaterThanOrEqual(1850);
    expect(pieces(true).filter((b) => b.kind === "splashback").reduce((s, b) => s + along(b), 0)).toBeGreaterThan(pieces(false).filter((b) => b.kind === "splashback").reduce((s, b) => s + along(b), 0) + 600);
  });

  it("un caisson à soi haut comme une colonne (« Mes meubles ») : pas de plan de travail dessus", () => {
    // Over the middle of its room (600 to 1250 along the run): a worktop without the mark, none with it.
    const over = (b: { from: number[]; to: number[] }) => Math.min(b.from[0]!, b.to[0]!) < 925 && Math.max(b.from[0]!, b.to[0]!) > 925;
    expect(pieces(false, { furnished: "sk9" }).filter((b) => b.kind === "worktop").some(over)).toBe(true);
    expect(pieces(false, { furnished: "sk9", tall: true }).filter((b) => b.kind === "worktop").some(over)).toBe(false);
  });

  it("une colonne à soi se règle comme une colonne (sa hauteur à elle), pas comme un bas", () => {
    const doc = { ...createReferencePlate(), features: [] } as CadDocument;
    expect(heldModel(doc, { id: "k1", model: "space", width: 600, furnished: "sk9", tall: true })).toBe("tall-colonne-garde-manger");
    expect(heldModel(doc, { id: "k1", model: "space", width: 600, furnished: "sk9" })).toBe("base-bas-2-portes");
  });
});
