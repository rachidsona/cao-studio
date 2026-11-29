/** Une recette de niche garde ses portes de niche ; reposée dans une niche d'une autre hauteur, ses étagères gardent leurs proportions. */
import { describe, expect, it } from "vitest";
import { readRecipe, withRecipe, type NicheRecipe } from "../../frontend/src/document/niche-recipe";
import { emptySketchGeometry, type PartitionParams } from "../../frontend/src/document/sketch";
import { createReferencePlate, type CadDocument, type NicheFeature, type SketchFeature } from "../../frontend/src/document/types";
import { partitionRecord, rebuildChain } from "../../frontend/src/sketcher/partition-history";
import { withSketchExtrusion } from "../../frontend/src/document/sketch-extrusion";

const column = (height: number): CadDocument => {
  const input: PartitionParams = { length: 600, height, thickness: 18, cases: 2, dividers: ["none"], boards: true, plinth: 150, outer: "side", single: "board", double: "side" };
  const record = partitionRecord("of1", "Colonne", input, [0, 0], 580);
  const rebuilt = rebuildChain({ ...emptySketchGeometry(), offsets: [record] }, "of1");
  if (typeof rebuilt === "string") throw new Error(rebuilt);
  const s: SketchFeature = { id: "sk1", type: "sketch", name: "Colonne", plane: "XZ", offset: 0, ...rebuilt.geometry, offsets: [record] };
  return withSketchExtrusion({ ...createReferencePlate(), features: [s] }, "sk1", s);
};
const place = { sketch: "sk1", partition: "of1", path: [0] };
const door = { type: "niche", fill: "door", diameter: 25, drop: 60, drawers: 3, gap: 3, thickness: 18, handles: false } as unknown as NicheRecipe["equipment"][number]["feature"];
const made = (doc: CadDocument | string) => {
  if (typeof doc === "string") throw new Error(doc);
  return doc;
};

describe("recette d'une niche : portes et hauteurs", () => {
  it("une porte sur la niche du bas et une sur les deux du haut reviennent ; à 200 cm au lieu de 220, les étagères suivent en proportion", () => {
    const recipe: NicheRecipe = { steps: [{ at: [], input: { count: 3, thickness: 18, mode: "set", fixed: 0, heights: [664, 580, 380, null] } }], equipment: [{ at: [0], feature: door, title: "Porte" }, { at: [2], feature: { ...door, span: [[3]] }, title: "Porte" }] };
    const tall = made(withRecipe(column(2200), place, recipe));
    const read = readRecipe(tall, place);
    expect(read.equipment.map((e) => [e.at, e.feature.span ?? null])).toEqual([[[0], null], [[2], [[3]]]]);
    expect(read.height).toBeGreaterThan(1900);
    const short = made(withRecipe(column(2000), place, read));
    const again = readRecipe(short, place);
    const k = again.height! / read.height!;
    expect(again.steps[0]!.input.heights![0]).toBeCloseTo(664 * k, 0);
    expect(short.features.filter((f): f is NicheFeature => f.type === "niche" && f.fill === "door").map((f) => f.span ?? null)).toEqual([null, [[0, 3]]]);
  });
});
