/** Les alertes du dressing en couleur : ce qui est rangé hors de portée de main, et les tringles trop longues. */
import { describe, expect, it } from "vitest";
import { dressingAlerts } from "../../frontend/src/document/dressing-alerts";
import { emptySketchGeometry, type PartitionParams } from "../../frontend/src/document/sketch";
import { createReferencePlate, type CadDocument, type NicheFeature, type SketchFeature } from "../../frontend/src/document/types";
import { partitionRecord, rebuildChain } from "../../frontend/src/sketcher/partition-history";

function sketch(id: string, input: PartitionParams, origin: [number, number]): SketchFeature {
  const rebuilt = rebuildChain({ ...emptySketchGeometry(), offsets: [partitionRecord(`of-${id}`, "Répartition", input, origin, 600)] }, `of-${id}`);
  if (typeof rebuilt === "string") throw new Error(rebuilt);
  return { id, type: "sketch", name: id, plane: "XZ", offset: 0, ...rebuilt.geometry };
}
const base: Omit<PartitionParams, "height" | "length" | "cases"> = { thickness: 18, dividers: ["single"], boards: true, plinth: 0, outer: "board", single: "board", double: "board" };
const rod = (patch: Partial<NicheFeature>): NicheFeature => ({ id: "n1", type: "niche", name: "Penderie 1", sketch: "w", partition: "of-w", niche: [0], fill: "rod", diameter: 25, drop: 60, drawers: 0, gap: 3, thickness: 18, handles: false, ...patch });

describe("alertes du dressing", () => {
  it("une tringle de 150 cm et des tiroirs posés à 2,1 m sont signalés ; une tringle de 90 cm à hauteur de main ne l'est pas", () => {
    // Two cases 1,5 m wide, a rod in the first; two cases 0,9 m wide, a rod in the first; boxes over 2,1 m with drawers.
    const wide = sketch("w", { ...base, length: 3054, height: 1800, cases: 2 }, [0, 0]);
    const narrow = sketch("n", { ...base, length: 1854, height: 1800, cases: 2 }, [4000, 0]);
    const high = sketch("h", { ...base, length: 1000, height: 400, cases: 2 }, [7000, 2100]);
    const doc = { ...createReferencePlate(), features: [wide, narrow, high, rod({}), rod({ id: "n2", sketch: "n", partition: "of-n" }), rod({ id: "n3", name: "Tiroirs 1", sketch: "h", partition: "of-h", niche: [1], fill: "drawers", drawers: 2 })] } as CadDocument;
    const alerts = dressingAlerts(doc);
    expect(alerts.map((a) => a.sketch).sort()).toEqual(["h", "w"]);
    expect(alerts.find((a) => a.sketch === "w")!.why).toMatch(/Tringle de 150 cm : elle fléchit au-delà de 120 cm/);
    expect(alerts.find((a) => a.sketch === "h")!.why).toMatch(/hors de portée/);
  });
});
