/** Un caisson sur pieds : ses côtés s'arrêtent sous le dessous, au lieu de descendre jusqu'au sol. */
import { describe, expect, it } from "vitest";
import { createReferencePlate, type CabinetFeature } from "../../frontend/src/document/types";
import { parseDocument } from "../../frontend/src/document/validate";
import { cabinetParts } from "../../frontend/src/features/cabinet-parts";

const cabinet = (construction: CabinetFeature["construction"]): CabinetFeature => ({ id: "c1", type: "cabinet", name: "Bas", origin: [0, 0, 0], width: 600, height: 870, depth: 580, thickness: 18, back: "applied", backThickness: 3, shelves: 1, plinth: 150, construction });
const part = (c: CabinetFeature, name: string) => cabinetParts(c).find((p) => p.name === name)!;

describe("caisson sur pieds", () => {
  it("côtés jusqu'au sol, ou jusqu'au dessous (sur pieds) ; le dessous entre les côtés, au-dessus du socle", () => {
    expect(part(cabinet("sides-through"), "Côté gauche").from[2]).toBe(0);
    const feet = cabinet("sides-to-bottom");
    expect([part(feet, "Côté gauche").from[2], part(feet, "Côté gauche").to[2]]).toEqual([150, 870]);
    expect([part(feet, "Dessous").from[0], part(feet, "Dessous").to[0]]).toEqual([18, 582]);
    expect(part(feet, "Dessous").from[2]).toBe(150);
    expect(cabinetParts(feet).map((p) => p.name)).toEqual(cabinetParts(cabinet("sides-through")).map((p) => p.name));
    // Saved and read again.
    expect(() => parseDocument({ ...createReferencePlate(), features: [feet] })).not.toThrow();
  });
});
