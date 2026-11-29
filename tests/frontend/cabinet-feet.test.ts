/** Un caisson « sur pieds » : ses pieds posés à l'OK, ils le suivent, partent avec lui, et ne reviennent pas ôtés à la main. */
import { describe, expect, it } from "vitest";
import { withCabinetFeet } from "../../frontend/src/document/cabinet-feet";
import { createReferencePlate, type CabinetFeature, type CadDocument, type TrimFeature } from "../../frontend/src/document/types";
import { parseDocument } from "../../frontend/src/document/validate";

const cab: CabinetFeature = { id: "c1", type: "cabinet", name: "Bas", origin: [0, 0, 0], width: 600, height: 870, depth: 560, thickness: 18, back: "applied", backThickness: 8, shelves: 1, plinth: 150, construction: "sides-to-bottom" };
const empty: CadDocument = { ...createReferencePlate(), features: [] };
const withCab = (c: CabinetFeature): CadDocument => ({ ...empty, features: [c] });
const feet = (d: CadDocument) => d.features.filter((f): f is TrimFeature => f.type === "trim" && f.feetOf === "c1");

describe("les pieds d'un caisson sur pieds", () => {
  it("posés à l'OK sous le dessous, du sol au socle ; ils suivent, partent, et ne reviennent pas ôtés", () => {
    const made = withCabinetFeet(empty, withCab(cab));
    const [t] = feet(made);
    expect(t!.parts).toHaveLength(4);
    expect(t!.parts.every((p) => p.hardware && p.radius === 15 && p.from[2] === 0 && p.to[2] === 150)).toBe(true);
    expect(t!.parts.map((p) => p.from[0])).toEqual([68, 68, 532, 532]);
    expect(() => parseDocument(JSON.parse(JSON.stringify(made)))).not.toThrow();
    // Moved and turned: they follow.
    const moved = { ...cab, origin: [1000, 0, 0] as [number, number, number], rotation: 90 as const };
    const after = withCabinetFeet(made, { ...made, features: made.features.map((f) => (f.id === "c1" ? moved : f)) });
    expect(feet(after)[0]!.id).toBe(t!.id);
    expect(feet(after)[0]!.parts.every((p) => p.from[0] <= 1000 && p.from[0] >= 1000 - 560)).toBe(true);
    // Sides to the floor again: gone.
    expect(feet(withCabinetFeet(made, { ...made, features: made.features.map((f) => (f.id === "c1" ? { ...cab, construction: "sides-through" as const } : f)) }))).toHaveLength(0);
    // Taken out by hand: not back.
    const removed = { ...made, features: made.features.filter((f) => f.type !== "trim") };
    expect(feet(withCabinetFeet(made, removed))).toHaveLength(0);
    // Sides to the floor: none.
    expect(feet(withCabinetFeet(empty, withCab({ ...cab, construction: "sides-through" })))).toHaveLength(0);
  });
});
