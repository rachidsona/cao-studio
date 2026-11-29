/** Le nom des murs dans la 3D : un corps de la pièce nommé « Mur … », et lui seul. */
import { describe, expect, it } from "vitest";
import { isWall } from "../../frontend/src/app/wall-labels";

describe("nom des murs dans la 3D", () => {
  it("un mur de la pièce porte son nom ; un meuble ou un corps hors de la pièce, non", () => {
    expect(isWall("Mur A", true)).toBe(true);
    expect(isWall("Mur B, suite", true)).toBe(true);
    expect(isWall("Mur A", false)).toBe(false);
    expect(isWall("Muret", true)).toBe(false);
    expect(isWall("Sol", true)).toBe(false);
  });
});
