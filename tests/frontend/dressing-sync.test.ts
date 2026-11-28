/** Le Plan de dressing et la 3D restent d'accord : une zone déplacée ou redimensionnée dans la 3D revient à sa place ; un numéro qu'un plan cite n'est pas redonné. */
import { describe, expect, it } from "vitest";
import { normalizeDoc } from "../../frontend/src/document/doc-normalizers";
import { deleteFeatures, uniqueId } from "../../frontend/src/document/operations";
import { withPlan, withZonePartition } from "../../frontend/src/document/plan-layout";
import { PLAN, planZones } from "../../frontend/src/document/plan-shapes";
import { createReferencePlate, type CadDocument, type SketchFeature } from "../../frontend/src/document/types";
import { isPartition } from "../../frontend/src/sketcher/partition-history";
import { moveSketchPlane } from "../../frontend/src/sketcher/move";

function dressing(): { doc: CadDocument; plan: string; zone: SketchFeature } {
  const settings = { ...PLAN, model: "I" as const, lengthA: 2000, height: 2200 };
  const made = withPlan({ ...createReferencePlate(), features: [] }, settings);
  const filled = withZonePartition(made.doc, made.id, planZones(settings)[0]!);
  if (typeof filled === "string") throw new Error(filled);
  return { doc: filled.doc, plan: made.id, zone: filled.doc.features.find((f): f is SketchFeature => f.type === "sketch" && f.name.startsWith("Plan — "))! };
}
const lengthOf = (s: SketchFeature) => ((s.offsets ?? []).find(isPartition)!.step as { input: { length: number } }).input.length;
const place = (s: SketchFeature) => [s.plane, s.offset, s.shift ?? null, s.frame ?? null];
const zoneIn = (doc: CadDocument, id: string) => doc.features.find((f): f is SketchFeature => f.id === id)!;
const bodies = (doc: CadDocument, sketch: string) => doc.features.filter((f) => f.type === "extrude" && f.sketch === sketch).length;

describe("plan de dressing et 3D d'accord", () => {
  it("une zone déplacée dans la 3D (Déplacer, Coller par face) revient à sa place, ses panneaux avec elle", () => {
    const { doc, zone } = dressing();
    const moved = { ...doc, features: doc.features.map((f) => (f.id === zone.id ? moveSketchPlane(zone, [300, 0, 150]) : f)) };
    expect(place(zoneIn(moved, zone.id))).not.toEqual(place(zone));
    const kept = normalizeDoc(doc, moved);
    expect(place(zoneIn(kept, zone.id))).toEqual(place(zone));
    expect(bodies(kept, zone.id)).toBe(bodies(doc, zone.id));
  });

  it("sa longueur changée hors du plan revient à celle du plan", () => {
    const { doc, zone } = dressing();
    const long: SketchFeature = { ...zone, offsets: zone.offsets!.map((r) => (isPartition(r) ? ({ ...r, step: { ...r.step, input: { ...(r.step as { input: object }).input, length: 2600 } } } as typeof r) : r)) };
    const kept = normalizeDoc(doc, { ...doc, features: doc.features.map((f) => (f.id === zone.id ? long : f)) });
    expect(lengthOf(zoneIn(kept, zone.id))).toBe(lengthOf(zone));
  });

  it("un numéro que le plan cite encore n'est pas redonné à une autre pièce : la zone supprimée ne revient pas sous une autre", () => {
    const { doc, plan, zone } = dressing();
    const gone = deleteFeatures(doc, [zone.id, ...doc.features.filter((f) => f.type === "extrude" && f.sketch === zone.id).map((f) => f.id)]).next;
    expect(gone.features.some((f) => f.id === zone.id)).toBe(false);
    // The plan still names it: a new sketch takes another number.
    expect((gone.features.find((f) => f.id === plan) as SketchFeature).dressingPlan!.made).toMatchObject({ [Object.keys((doc.features.find((f) => f.id === plan) as SketchFeature).dressingPlan!.made!)[0]!]: zone.id });
    expect(uniqueId(gone, "sk")).not.toBe(zone.id);
  });
});
