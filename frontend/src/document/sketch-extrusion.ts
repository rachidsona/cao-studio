/**
 * A sketch stored with the extrusions made in the same step (a Répartition and its divisions): each element is a body
 * of its own (they touch, so one extrusion would fuse them), named after what it is; the bodies a step made before
 * are replaced and keep what they carried (material, edges, layer, appearance), and the step remembers its new ones;
 * the doors of its partitions follow, and its modules programmed their niches (module-follow.ts). Pure: used by the
 * sketch controller and by the Dressing assistant.
 */
import type { SketchGeometry } from "./sketch";
import type { SketchExtrusion } from "../sketcher/mode";
import { addExtrude, bodyOrigin, deleteFeature, dependentsOf, findFeature, uniqueId, uniqueName, updateFeature } from "./operations";
import { withModulesFollowing } from "./module-follow";
import { syncPartitionDoors } from "./partition-doors";
import { featureInputs, featureOfBody, PART_SEPARATOR, type BodyInfo, type CadDocument, type Feature, type NicheFeature, type SketchFeature } from "./types";

/**
 * What is done by hand on a panel — drillings, chamfers, fillets, machinings, a move, a turn, an alignment, a
 * deformation —: carried to the panel made again in its place, so that a change made on a piece stays its own.
 */
const WORK = new Set<Feature["type"]>(["hole", "chamfer", "fillet", "machining", "move", "rotate", "align", "modifier"]);

/**
 * The work done on the bodies a step makes again (a hole, then a chamfer on the holed panel…), in its order, with what
 * it carried (material, name, hidden); only work that reads nothing but those bodies and work of its own.
 */
function workOn(doc: CadDocument, bodies: readonly string[], sketchId: string) {
  const own = new Set(bodies);
  const deps = new Set(bodies.flatMap((id) => dependentsOf(doc, id)));
  const kept: Feature[] = [];
  const ids = new Set<string>();
  for (const f of doc.features) {
    if (!deps.has(f.id) || own.has(f.id) || ("sketch" in f && f.sketch === sketchId) || !WORK.has(f.type)) continue;
    if (!featureInputs(f).every((input) => own.has(featureOfBody(input)) || ids.has(featureOfBody(input)))) continue;
    kept.push(structuredClone(f));
    ids.add(f.id);
  }
  const mine = (key: string) => ids.has(featureOfBody(key));
  return {
    features: kept,
    info: Object.fromEntries(Object.entries(doc.bodyInfo ?? {}).filter(([key]) => mine(key))),
    names: Object.fromEntries(Object.entries(doc.bodyNames ?? {}).filter(([key]) => mine(key))),
    hidden: (doc.hiddenBodies ?? []).filter(mine),
  };
}

/** `work` put back on the bodies made again (`map`: old body → new body); a piece of work on a body not made again is left out. */
function withWorkBack(doc: CadDocument, work: ReturnType<typeof workOn>, map: ReadonlyMap<string, string>): CadDocument {
  const gone = new Set<string>();
  const features: Feature[] = [];
  for (const f of work.features) {
    const [input] = featureInputs(f);
    const owner = input ? featureOfBody(input) : "";
    const to = map.get(owner) ?? (work.features.some((w) => w.id === owner) && !gone.has(owner) ? owner : undefined);
    if (!input || !to || findFeature(doc, f.id)) {
      gone.add(f.id);
      continue;
    }
    const part = input.includes(PART_SEPARATOR) ? input.slice(input.indexOf(PART_SEPARATOR)) : "";
    features.push({ ...f, target: `${to}${part}` } as Feature);
  }
  if (!features.length) return doc;
  const kept = (key: string) => !gone.has(featureOfBody(key));
  return {
    ...doc,
    features: [...doc.features, ...features],
    bodyInfo: { ...doc.bodyInfo, ...Object.fromEntries(Object.entries(work.info).filter(([k]) => kept(k))) },
    bodyNames: { ...doc.bodyNames, ...Object.fromEntries(Object.entries(work.names).filter(([k]) => kept(k))) },
    ...(work.hidden.some(kept) ? { hiddenBodies: [...new Set([...(doc.hiddenBodies ?? []), ...work.hidden.filter(kept)])] } : {}),
  };
}

/** Drawers and rods of this sketch as changed in the step: each one replaces its own; a new one gets an id and a name of its own. */
function withNiches(doc: CadDocument, sketchId: string, niches: readonly NicheFeature[] = []): CadDocument {
  let next = doc;
  for (const f of niches) {
    if (f.sketch !== sketchId) continue;
    if (findFeature(next, f.id)?.type === "niche") next = { ...next, features: next.features.map((g) => (g.id === f.id ? structuredClone(f) : g)) };
    else next = { ...next, features: [...next.features, { ...structuredClone(f), id: uniqueId(next, f.fill === "rod" ? "pd" : f.fill === "accessory" ? "ac" : "td"), name: uniqueName(next, f.name.replace(/ \d+$/, "")) }] };
  }
  return next;
}

/** « Côté 3 »: the next number after the bodies of this name already in the document. */
export function nextNumber(doc: CadDocument, name: string): number {
  const used = doc.features.map((f) => new RegExp(`^${name} (\\d+)$`).exec(f.name)?.[1]).filter((n): n is string => n !== undefined).map(Number);
  return Math.max(0, ...used) + 1;
}

/** What these bodies carry, kind by kind (« Étagère », « Côté »…), in their order. */
function carried(doc: CadDocument, bodies: string[]): Map<string, (BodyInfo & { hidden?: true })[]> {
  const kinds = new Map<string, (BodyInfo & { hidden?: true })[]>();
  for (const id of bodies) {
    const f = findFeature(doc, id);
    const kind = (f?.name ?? "").replace(/ \d+$/, "");
    // Its material, and whether it was hidden: made again, the k-th of a kind keeps both.
    kinds.set(kind, [...(kinds.get(kind) ?? []), { ...(doc.bodyInfo?.[id] ?? {}), ...(f?.hidden ? { hidden: true as const } : {}) }]);
  }
  return kinds;
}

/** The step of a Répartition that made this body — the partition, or a division of its niches — and its sketch. */
export function stepOfBody(doc: CadDocument, body: string): { sketch: string; offset: string; name: string; kind: "partition" | "shelves" } | null {
  const origin = bodyOrigin(doc, body);
  for (const f of doc.features) {
    if (f.type !== "sketch") continue;
    const record = f.offsets?.find((r) => r.bodies?.includes(origin));
    if (record?.step) return { sketch: f.id, offset: record.id, name: record.name, kind: record.step.kind };
  }
  return null;
}

export function withSketchExtrusion(base: CadDocument, featureId: string, geometry: SketchGeometry, extrusion?: SketchExtrusion): CadDocument {
  const pruned = (extrusion?.removeNiches ?? []).reduce((d, id) => (findFeature(d, id)?.type === "niche" ? deleteFeature(d, id) : d), base);
  const updated = withNiches(updateFeature(pruned, featureId, (f) => (f.type === "sketch" ? { ...f, ...geometry } : f)), featureId, extrusion?.niches);
  const doc = (extrusion?.repath ?? []).reduce((d, { partition, path }) => ({ ...d, features: d.features.map((f) => (f.type === "niche" && f.sketch === featureId && f.partition === partition && (f.fill === "rod" || f.fill === "drawers") ? { ...f, niche: path(f.niche) } : f)) }), updated);
  // The doors of its partitions follow (made, changed or taken away with their step), and its modules programmed their niches.
  if (!extrusion) return withModulesFollowing(syncPartitionDoors(doc, featureId), featureId);
  let next = doc;
  const { clip, ceiling, host, offsets } = (findFeature(doc, featureId) ?? {}) as Pick<SketchFeature, "clip" | "ceiling" | "host" | "offsets">;
  // In a body furnished, shelves may lean (ShelfParams.lean): each of their bodies turned so.
  const leanOf = (record?: string) => {
    const step = host && record ? offsets?.find((o) => o.id === record)?.step : undefined;
    return step?.kind === "shelves" ? step.input.lean : undefined;
  };
  const kept = new Map(extrusion.groups.map((group) => [group, carried(doc, group.remove ?? [])]));
  // The drillings, chamfers and machinings on them, to put back on the panels made again in their places.
  const work = workOn(doc, extrusion.groups.flatMap((g) => g.remove ?? []), featureId);
  /** Old body → the one made in its place: the k-th of a kind for the k-th. */
  const olds = new Map(extrusion.groups.map((group) => {
    const byKind = new Map<string, string[]>();
    for (const id of group.remove ?? []) {
      const kind = (findFeature(doc, id)?.name ?? "").replace(/ \d+$/, "");
      byKind.set(kind, [...(byKind.get(kind) ?? []), id]);
    }
    return [group, byKind];
  }));
  const anew = new Map<string, string>();
  // Every body made again is removed first, so the new ones are numbered from 1 again (Cloison 1, 2…).
  for (const group of extrusion.groups) for (const old of group.remove ?? []) next = deleteFeature(next, old);
  for (const group of extrusion.groups) {
    const made: string[] = [];
    const lean = leanOf(group.record);
    for (const element of group.elements) {
      next = addExtrude(next, featureId, group.distance);
      const id = next.features[next.features.length - 1]?.id as string;
      const name = element.numbered ? `${element.name} ${nextNumber(next, element.name)}` : element.name;
      next = updateFeature(next, id, (f) => (f.type === "extrude" ? { ...f, name, regions: [element.probe], ...(clip ? { clip } : {}), ...(ceiling ? { ceiling } : {}), ...(host ? { host } : {}), ...(lean ? { lean } : {}) } : f));
      next = { ...next, bodyNames: { ...next.bodyNames, [id]: name } };
      // The k-th of a kind from the k-th; one more than before from the last.
      const before = kept.get(group)?.get(element.name);
      const info = before && before.length > 1 ? before.shift() : before?.[0];
      const { hidden, ...look } = info ?? {};
      if (Object.keys(look).length) next = { ...next, bodyInfo: { ...next.bodyInfo, [id]: look } };
      if (hidden) next = updateFeature(next, id, (f) => ({ ...f, hidden: true }));
      const was = olds.get(group)?.get(element.name)?.shift();
      if (was) anew.set(was, id);
      made.push(id);
    }
    // The step remembers its bodies, to make them again when it is changed.
    const record = group.record;
    if (record) next = updateFeature(next, featureId, (f) => (f.type === "sketch" ? { ...f, offsets: f.offsets?.map((o) => (o.id === record ? { ...o, bodies: made } : o)) } : f));
  }
  next = withWorkBack(next, work, anew);
  return withModulesFollowing(syncPartitionDoors(next, featureId), featureId);
}
