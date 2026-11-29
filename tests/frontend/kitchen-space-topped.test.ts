/** Une place libre du bas « Plan dessus » : le plan de travail et la crédence passent au-dessus, comme sur un meuble. */
import { describe, expect, it } from "vitest";
import { kitchenPlanIn, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { kitchenFromPlan } from "../../frontend/src/document/kitchen-plan-build";
import { kitchenRoomInfo } from "../../frontend/src/document/kitchen-plan-room";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CadDocument, type KitchenRunItem } from "../../frontend/src/document/types";

const pieces = (topped: boolean) => {
  const space: KitchenRunItem = { id: "s1", model: "space", width: 650, ...(topped ? { topped: true as const } : {}) };
  const runs = { A: [{ id: "i1", model: "base-bas-1-porte", width: 600 }, space, { id: "i2", model: "base-bas-1-porte", width: 600 }] };
  const made = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, splashback: true, runs, made: {} });
  const plan = kitchenPlanIn(made.doc, made.id)!;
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
});
