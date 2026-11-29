/**
 * The bodies of the navigator grouped by corps, then by what they are. Each corps — a Répartition, with its divisions
 * and what equips its niches — has its folder, where its first body stood; inside it, the pieces — Dessous, Dessus,
 * Côté, Étagère, Cloison, numbered — go in a folder each (« Étagères », « Côtés »…) as soon as there are two of a kind,
 * so that the Étagères of two cabinets are never mixed. The other bodies, and the folders already made, stay.
 */
import type { BodyEntry, BodyRow } from "./browser";

/** The kinds of pieces, with the name of their folder. */
const KINDS: [RegExp, string, string][] = [
  [/^Dessous( \d+)?$/, "dessous", "Dessous"],
  [/^Dessus( \d+)?$/, "dessus", "Dessus"],
  [/^Côté( \d+)?$/, "cote", "Côtés"],
  [/^Étagère( \d+)?$/, "etagere", "Étagères"],
  [/^Cloison( \d+)?$/, "cloison", "Cloisons"],
];

/** The kind of a body by its name (null: not a piece of a Répartition). */
export function bodyKind(name: string): { id: string; folder: string } | null {
  const kind = KINDS.find(([pattern]) => pattern.test(name.trim()));
  return kind ? { id: kind[1], folder: kind[2] } : null;
}

/** The pieces in a folder per kind; `scope` keeps the folders of two corps apart (and their fold remembered apart). */
export function groupByKind(entries: BodyEntry[], scope = ""): BodyEntry[] {
  const members = new Map<string, BodyRow[]>();
  for (const entry of entries) {
    if (!("body" in entry)) continue;
    const kind = bodyKind(entry.body.label || entry.body.item.name);
    if (kind) members.set(kind.id, [...(members.get(kind.id) ?? []), entry.body]);
  }
  const out: BodyEntry[] = [];
  const placed = new Set<string>();
  for (const entry of entries) {
    const kind = "body" in entry ? bodyKind(entry.body.label || entry.body.item.name) : null;
    const rows = kind ? (members.get(kind.id) ?? []) : [];
    if (!kind || rows.length < 2) {
      out.push(entry);
      continue;
    }
    if (placed.has(kind.id)) continue;
    placed.add(kind.id);
    out.push({ group: { id: `kind:${scope}${kind.id}`, name: kind.folder, entries: rows.map((body) => ({ body })) } });
  }
  return out;
}

/**
 * A folder per corps (`corpsOf`: the corps of an entry, null for a body of its own), its pieces grouped by kind inside;
 * then the pieces left outside any corps grouped by kind as before.
 */
export function groupByCorps(entries: BodyEntry[], corpsOf: (entry: BodyEntry) => { id: string; name: string } | null, scope = ""): BodyEntry[] {
  const members = new Map<string, BodyEntry[]>();
  const corps = entries.map(corpsOf);
  entries.forEach((entry, i) => {
    const c = corps[i];
    if (c) members.set(c.id, [...(members.get(c.id) ?? []), entry]);
  });
  const out: BodyEntry[] = [];
  const placed = new Set<string>();
  entries.forEach((entry, i) => {
    const c = corps[i];
    if (!c) out.push(entry);
    else if (!placed.has(c.id)) {
      placed.add(c.id);
      out.push({ group: { id: `corps:${scope}${c.id}`, name: c.name, entries: groupByKind(members.get(c.id) ?? [], `${scope}${c.id}:`) } });
    }
  });
  return groupByKind(out, scope);
}

/**
 * Each drawer in a folder of its own (« Tiroir 2 »), its front split into a frame in it too, wherever its pieces were:
 * one click on the folder selects the whole drawer. `drawerOf`: the drawer of a body (a key and its name), or null.
 */
export function groupByDrawer(entries: BodyEntry[], drawerOf: (bodyId: string) => { key: string; name: string } | null, scope = ""): BodyEntry[] {
  const rows = new Map<string, { name: string; bodies: BodyRow[] }>();
  const visit = (entry: BodyEntry) => {
    if ("group" in entry) return entry.group.entries.forEach(visit);
    const d = drawerOf(entry.body.item.id);
    if (d) rows.set(d.key, { name: d.name, bodies: [...(rows.get(d.key)?.bodies ?? []), entry.body] });
  };
  entries.forEach(visit);
  const drawers = [...rows].filter(([, d]) => d.bodies.length > 1);
  if (!drawers.length) return entries;
  const moved = new Map(drawers.flatMap(([key, d]) => d.bodies.map((b) => [b.item.id, key] as const)));
  const folder = (key: string): BodyEntry => {
    const d = rows.get(key)!;
    return { group: { id: `drawer:${scope}${key}`, name: d.name, entries: d.bodies.map((body) => ({ body })) } };
  };
  const placed = new Set<string>();
  // Each drawer's folder where its first piece was; the folders it emptied go.
  const rebuild = (list: BodyEntry[]): BodyEntry[] =>
    list.flatMap((entry): BodyEntry[] => {
      if ("group" in entry) {
        const inside = rebuild(entry.group.entries);
        return inside.length ? [{ group: { ...entry.group, entries: inside } }] : [];
      }
      const key = moved.get(entry.body.item.id);
      if (!key) return [entry];
      if (placed.has(key)) return [];
      placed.add(key);
      return [folder(key)];
    });
  return rebuild(entries);
}

/**
 * The pieces of a kitchen plan in a folder per wall (« Mur A », « Îlot »), where the first of them stood: inside, its
 * units (a corps, the bodies of a cabinet) as they were, and its loose pieces — worktops, plinths, fillers… — in a
 * folder per kind as soon as there are two. `wallOf`: the wall of a body ({ key, name }), null off any plan;
 * `kindOf`: the kind of a loose body and its folder's name.
 */
export function groupByWall(entries: BodyEntry[], wallOf: (bodyId: string) => { key: string; name: string } | null, kindOf: (bodyId: string) => { key: string; name: string }, scope = ""): BodyEntry[] {
  const first = (entry: BodyEntry): string | undefined => ("group" in entry ? entry.group.entries.map(first).find(Boolean) : entry.body.item.id);
  const walls = new Map<string, { name: string; entries: BodyEntry[] }>();
  const keyOf = entries.map((entry) => {
    const body = first(entry);
    const wall = body ? wallOf(body) : null;
    if (wall) walls.set(wall.key, { name: wall.name, entries: [...(walls.get(wall.key)?.entries ?? []), entry] });
    return wall?.key;
  });
  const placed = new Set<string>();
  return entries.flatMap((entry, i): BodyEntry[] => {
    const key = keyOf[i];
    if (!key) return [entry];
    if (placed.has(key)) return [];
    placed.add(key);
    const wall = walls.get(key)!;
    // A unit made board by board (an L corner, a casquette in L: « Caisson haut d'angle en L B — dessous »): its boards in its folder.
    const unitOf = (e: BodyEntry) => ("body" in e && e.body.item.name.includes(" — ") ? e.body.item.name.slice(0, e.body.item.name.indexOf(" — ")) : null);
    const units = new Map<string, BodyRow[]>();
    for (const e of wall.entries) { const u = unitOf(e); if (u && "body" in e) units.set(u, [...(units.get(u) ?? []), e.body]); }
    const boarded = new Set<string>();
    wall.entries = wall.entries.flatMap((e): BodyEntry[] => {
      const u = unitOf(e);
      if (!u || (units.get(u)?.length ?? 0) < 2) return [e];
      if (boarded.has(u)) return [];
      boarded.add(u);
      return [{ group: { id: `wallunit:${scope}${key}:${u}`, name: u, entries: units.get(u)!.map((body) => ({ body })) } }];
    });
    // Its loose pieces of a kind together: « Plinthes », « Plans de travail »…
    const kinds = new Map<string, { name: string; rows: BodyRow[] }>();
    for (const e of wall.entries) if ("body" in e) { const k = kindOf(e.body.item.id); kinds.set(k.key, { name: k.name, rows: [...(kinds.get(k.key)?.rows ?? []), e.body] }); }
    const done = new Set<string>();
    const inside = wall.entries.flatMap((e): BodyEntry[] => {
      if (!("body" in e)) return [e];
      const k = kindOf(e.body.item.id), rows = kinds.get(k.key)!.rows;
      if (rows.length < 2) return [e];
      if (done.has(k.key)) return [];
      done.add(k.key);
      return [{ group: { id: `wallkind:${scope}${key}:${k.key}`, name: k.name, entries: rows.map((body) => ({ body })) } }];
    });
    return [{ group: { id: `wall:${scope}${key}`, name: wall.name, entries: inside } }];
  });
}
