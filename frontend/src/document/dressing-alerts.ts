/**
 * Ce que le dressing dessiné laisse à revoir, niche par niche, pour le montrer en couleur sur le meuble : ce qui est
 * rangé hors de portée de main (des tiroirs, un accessoire, une tringle posés haut : document/high-storage.ts) et les
 * tringles plus longues que ce qu'elles portent sans fléchir (LONGEST_ROD). Pur.
 */
import { LONGEST_ROD } from "./dressing-modules";
import { highNiches } from "./high-storage";
import type { CadDocument, NicheFeature, SketchFeature } from "./types";
import { leafNiches } from "../sketcher/partition-history";

export interface NicheAlert {
  sketch: string;
  partition: string;
  path: number[];
  why: string;
}

const cm = (mm: number) => `${Number((mm / 10).toFixed(0))} cm`;
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

export function dressingAlerts(doc: CadDocument): NicheAlert[] {
  // Out of reach with something in it (an empty niche up there is seasonal storage; a pull-down rail is the answer).
  const high = highNiches(doc, cm).filter((n) => n.holds !== "vide" && !n.advice.startsWith("Penderie escamotable")).map((n) => ({ sketch: n.sketch, partition: n.partition, path: n.path, why: n.advice }));
  const long: NicheAlert[] = [];
  for (const rod of doc.features.filter((f): f is NicheFeature => f.type === "niche" && f.fill === "rod" && !f.suppressed && !!f.sketch)) {
    const sketch = doc.features.find((f): f is SketchFeature => f.id === rod.sketch && f.type === "sketch");
    const niche = sketch ? leafNiches(sketch).find((n) => n.partition === rod.partition && same(n.path, rod.niche)) : undefined;
    const width = niche ? niche.box.x1 - niche.box.x0 : 0;
    if (niche && width > LONGEST_ROD + 1e-6) long.push({ sketch: rod.sketch!, partition: rod.partition, path: rod.niche, why: `Tringle de ${cm(width)} : elle fléchit au-delà de ${cm(LONGEST_ROD)} ; une cloison ou un support au milieu.` });
  }
  return [...high, ...long.filter((l) => !high.some((h) => h.sketch === l.sketch && h.partition === l.partition && same(h.path, l.path)))];
}
