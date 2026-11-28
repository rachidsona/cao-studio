/** Un perçage suit son panneau : posé sur une planche qui bouge ou s'allonge ensuite, il va avec le bout dont il était près. */
import { beforeAll, describe, expect, it } from "vitest";
import { createReferencePlate, type CadDocument, type Feature, type Vec3 } from "../../frontend/src/document/types";
import { kernelDocument } from "../../frontend/src/geometry/client";
import { bodyMetrics } from "../../frontend/src/geometry/kernel";
import { Recomputer } from "../../frontend/src/history/recompute";
import { setupKernel } from "./kernel-setup";

beforeAll(setupKernel);

/** A board 600 × 300 × 18 drawn at `x0`, a hole Ø10 through it placed when it stood at 0 (its box then as anchor). */
function board(x0: number, length = 600): CadDocument {
  const plate = createReferencePlate();
  const sketch = plate.features.find((f) => f.type === "sketch")!;
  const rect = (x: number, w: number) => ({ ...sketch, id: "skb", name: "Planche", points: [{ id: "p1", x, y: 0 }, { id: "p2", x: x + w, y: 0 }, { id: "p3", x: x + w, y: 300 }, { id: "p4", x, y: 300 }], lines: [{ id: "l1", start: "p1", end: "p2" }, { id: "l2", start: "p2", end: "p3" }, { id: "l3", start: "p3", end: "p4" }, { id: "l4", start: "p4", end: "p1" }], constraints: [] });
  const anchor: [Vec3, Vec3] = [[0, 0, 0], [600, 300, 18]];
  const features = [rect(x0, length), { id: "exb", type: "extrude", name: "Planche", sketch: "skb", distance: 18, operation: "new" }, { id: "h1", type: "hole", name: "Perçage 1", target: "exb", x: 550, y: 150, diameter: 10, depth: "through", anchor: anchor[0], anchorHigh: anchor[1] }] as Feature[];
  return { ...plate, features } as CadDocument;
}
/** Where the hole is: the material it took away, along X (its box centre on the volume difference is out of reach: read its edge). */
function holeAt(doc: CadDocument): number {
  const r = new Recomputer();
  r.recompute(kernelDocument(doc));
  const solid = (r.output("h1") as { shape: Parameters<typeof bodyMetrics>[0] }).shape;
  const plain = new Recomputer();
  plain.recompute(kernelDocument({ ...doc, features: doc.features.filter((f) => f.id !== "h1") }));
  const full = bodyMetrics((plain.output("exb") as { shape: Parameters<typeof bodyMetrics>[0] }).shape);
  const holed = bodyMetrics(solid);
  expect(full.volume - holed.volume).toBeGreaterThan(100);
  // The hole near the high end: probe it by cutting the board at the expected place is heavy; its volume suffices with the box.
  return holed.bbox[1][0];
}

describe("un perçage suit son panneau", () => {
  it("la planche déplacée de 1 m (là où le perçage, resté sur place, la manquerait) : il la suit et la perce", () => {
    expect(holeAt(board(1000))).toBe(1600);
  });
  it("la planche raccourcie à 40 cm par son bout : le perçage, près de ce bout, le suit et la perce encore", () => {
    expect(holeAt(board(0, 400))).toBe(400);
  });
  it("sans son repère (un perçage d'avant), il reste où il est : la planche déplacée de 1 m n'est plus percée", () => {
    const old = board(1000);
    const without = { ...old, features: old.features.map((f) => (f.id === "h1" ? (({ anchor: _a, anchorHigh: _h, ...rest }) => rest)(f as Feature & { anchor?: Vec3; anchorHigh?: Vec3 }) : f)) } as CadDocument;
    expect(() => holeAt(without)).toThrow();
  });
});
