/**
 * Les pieds d'un caisson « sur pieds » (construction « Côtés jusqu'au dessous ») : posés sous son dessous dès qu'il le
 * devient, puis tenus à sa place — déplacé, tourné, d'une autre taille ou d'un autre socle, ils le suivent ; il n'est plus
 * sur pieds, ou il est supprimé : ils partent avec. Ôtés à la main, ils ne reviennent pas. Pur (doc-normalizers.ts).
 */
import { cabinetParts } from "../features/cabinet-parts";
import { feetUnder } from "../features/finish-parts";
import { uniqueId, uniqueName } from "./operations";
import type { CabinetFeature, CadDocument, TrimFeature, Vec3 } from "./types";

/** Room under the bottom for a foot (mm). */
const MIN_ROOM = 20;

const onFeet = (f: CabinetFeature | undefined): f is CabinetFeature => f?.construction === "sides-to-bottom" && f.plinth >= MIN_ROOM;

/** Its feet, where it stands: under its bottom, from its floor, turned with it. */
export function cabinetFeet(f: CabinetFeature): TrimFeature["parts"] {
  const bottom = cabinetParts(f).find((p) => p.name === "Dessous");
  if (!bottom) return [];
  const [ox, oy, oz] = f.origin;
  const a = ((f.rotation ?? 0) * Math.PI) / 180;
  const turn = ([x, y, z]: Vec3): Vec3 => [ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a), oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a), z];
  return feetUnder([bottom.from, bottom.to], [oz, oz + f.plinth]).map((p) => ({ ...p, from: turn(p.from), to: turn(p.to) }));
}

const same = (a: TrimFeature["parts"], b: TrimFeature["parts"]) => JSON.stringify(a) === JSON.stringify(b);

/** The feet of the caissons on feet in `next` kept in step with them; added to one that just went on feet. */
export function withCabinetFeet(prev: CadDocument, next: CadDocument): CadDocument {
  const cabinet = (doc: CadDocument, id: string) => doc.features.find((f): f is CabinetFeature => f.id === id && f.type === "cabinet");
  let changed = false;
  const features = next.features.flatMap((f) => {
    if (f.type !== "trim" || !f.feetOf) return [f];
    const c = cabinet(next, f.feetOf);
    if (!onFeet(c)) return (changed = true), [];
    const parts = cabinetFeet(c);
    if (!parts.length) return (changed = true), [];
    return same(parts, f.parts) ? [f] : ((changed = true), [{ ...f, parts }]);
  });
  let doc: CadDocument = changed ? { ...next, features } : next;
  const held = new Set(features.flatMap((f) => (f.type === "trim" && f.feetOf ? [f.feetOf] : [])));
  for (const c of next.features) {
    if (c.type !== "cabinet" || !onFeet(c) || held.has(c.id) || onFeet(cabinet(prev, c.id))) continue;
    const parts = cabinetFeet(c);
    if (parts.length) doc = { ...doc, features: [...doc.features, { id: uniqueId(doc, "fi"), type: "trim", name: uniqueName(doc, `Pieds ${c.name}`), parts, feetOf: c.id }] };
  }
  return doc;
}
