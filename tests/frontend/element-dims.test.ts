/** « Cotes de l'élément » : largeur, profondeur et hauteur hors tout d'une boîte, du côté qu'on voit, comme une mise en plan. */
import { describe, expect, it } from "vitest";
import { boxDimensions, dimensionSegments } from "../../frontend/src/app/element-dims";
import type { Vec3 } from "../../frontend/src/document/types";

describe("cotes de l'élément", () => {
  const box: [Vec3, Vec3] = [[0, 0, 0], [600, 580, 870]];
  it("ses trois cotes hors tout, posées du côté de l'œil et sorties vers lui", () => {
    const seen = boxDimensions(box, [2000, -3000, 1500]);
    expect(seen.map((d) => [d.name, d.length])).toEqual([["width", 600], ["depth", 580], ["height", 870]]);
    // Seen from the front (y < 0) and the right (x > 600): on those sides, set off towards the eye.
    expect(seen[0]).toMatchObject({ a: [0, 0, 0], b: [600, 0, 0], out: [0, -1, 0] });
    expect(seen[1]).toMatchObject({ a: [600, 0, 0], b: [600, 580, 0], out: [1, 0, 0] });
    // The height beside it, up its front corner, never across its face.
    expect(seen[2]).toMatchObject({ a: [600, 0, 0], b: [600, 0, 870], out: [1, 0, 0] });
    // From behind on the left: the other sides.
    expect(boxDimensions(box, [-500, 3000, 0])[0]).toMatchObject({ a: [0, 580, 0], out: [0, 1, 0] });
  });

  it("une ligne de cote : deux lignes d'attache, la ligne décalée, une flèche à chaque bout", () => {
    const s = dimensionSegments([0, 0, 0], [600, 0, 0], [0, -1, 0]);
    expect(s).toHaveLength(14);
    // The line itself, 120 mm off the edge, end to end.
    expect(s[4]!.toArray()).toEqual([0, -120, 0]);
    expect(s[5]!.toArray()).toEqual([600, -120, 0]);
    // Its arrows point outwards: their wings go back along the line.
    expect(s[7]!.x).toBeGreaterThan(0);
    expect(s[11]!.x).toBeLessThan(600);
  });
});
