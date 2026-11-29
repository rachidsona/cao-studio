/** Étagères et cloisons posées, réglées, ôtées depuis le panneau de la Répartition, sans leur outil. */
import { describe, expect, it } from "vitest";
import { withDivisionCount, withDivisionRemoved, withNicheDivided } from "../../frontend/src/document/niche-divide";
import { emptySketchGeometry, type PartitionParams } from "../../frontend/src/document/sketch";
import { withSketchExtrusion } from "../../frontend/src/document/sketch-extrusion";
import { createReferencePlate, type CadDocument, type SketchFeature } from "../../frontend/src/document/types";
import { extrusionGroups, isShelves, partitionRecord, rebuildChain } from "../../frontend/src/sketcher/partition-history";

const INPUT: PartitionParams = { length: 1000, height: 2000, thickness: 18, cases: 2, dividers: ["single"], boards: true, plinth: 0, outer: "board", single: "board", double: "board" };
function partitioned(): CadDocument {
  const record = partitionRecord("of1", "Répartition 2 cases", INPUT, [0, 0], 400);
  const rebuilt = rebuildChain({ ...emptySketchGeometry(), offsets: [record] }, "of1");
  if (typeof rebuilt === "string") throw new Error(rebuilt);
  const s: SketchFeature = { id: "sk1", type: "sketch", name: "Esquisse 1", plane: "XZ", offset: 0, ...emptySketchGeometry() };
  const doc = { ...createReferencePlate(), features: [s] };
  return withSketchExtrusion(doc, "sk1", { ...s, offsets: [record], ...rebuilt.geometry }, { groups: extrusionGroups([], rebuilt) });
}
const steps = (d: CadDocument) => ((d.features.find((f) => f.id === "sk1") as SketchFeature).offsets ?? []).filter(isShelves);
const bodies = (d: CadDocument) => d.features.filter((f) => f.type === "extrude").length;

describe("étagères et cloisons depuis le panneau", () => {
  it("posées dans une niche, leur nombre changé, ôtées : la Répartition et ses panneaux suivent", () => {
    const doc = partitioned();
    const before = bodies(doc);
    const shelves = withNicheDivided(doc, "sk1", "of1", [0], 2, false);
    if (typeof shelves === "string") throw new Error(shelves);
    expect(steps(shelves).map((r) => [r.name, r.step.input.count, r.step.niche])).toEqual([["Étagères 1", 2, [0]]]);
    expect(bodies(shelves)).toBeGreaterThan(before);
    const cloisons = withNicheDivided(shelves, "sk1", "of1", [1], 1, true);
    if (typeof cloisons === "string") throw new Error(cloisons);
    expect(steps(cloisons).map((r) => [r.name, !!r.step.input.vertical])).toEqual([["Étagères 1", false], ["Cloisons 1", true]]);
    const three = withDivisionCount(cloisons, "sk1", steps(cloisons)[0]!.id, 3);
    if (typeof three === "string") throw new Error(three);
    expect(steps(three)[0]!.step.input.count).toBe(3);
    const gone = withDivisionRemoved(three, "sk1", steps(three)[1]!.id);
    expect(steps(gone).map((r) => r.name)).toEqual(["Étagères 1"]);
  });
});
