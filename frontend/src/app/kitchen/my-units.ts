/**
 * « Mes meubles », en tête du panneau Meubles de cuisine : ses propres caissons, ajoutés à la liste.
 * - On les décrit : nom, sorte (bas, haut, colonne), cotes, socle, façades, étagères.
 * - Ou on reprend le caisson sélectionné dans le projet.
 *
 * Un clic sur l'un d'eux le pose dans la cuisine comme ceux du commerce (document/kitchen-catalog.ts) ; ✕ le retire
 * de la liste. Repris d'un caisson, il garde ses réglages (épaisseurs, fond, construction, façades) et ses matières.
 * Gardé de nouveau sous le même nom, il est mis à jour (sa version monte) au lieu d'être doublé — sous un autre nom
 * tapé, il est gardé comme nouveau ; les meubles déjà posés gardent leur copie, jusqu'à « ↻ » qui les refait comme lui
 * (ce qu'on y a réglé sur place reste). La liste suit le compte, pour tous les projets (persistence/kept-data.ts).
 */
import { KINDS, customEntry, entryFromCabinet, ownNamed, withOwnKept, type CatalogEntry, type UnitKind } from "../../document/kitchen-catalog";
import type { CabinetFeature, CadDocument, DisplayUnit } from "../../document/types";
import { formatLength, fromDisplay, toDisplay } from "../../measurements/units";
import { ownPlacedOld, withOwnApplied } from "../../document/kitchen-floor";
import { ownCaissonsOld, withOwnCaissonsApplied } from "../../document/cabinet-furnish";
import { el } from "../../ui/dom";
import type { Editor } from "../editor";

const KEY = "cao.kitchen-own-units";
const FIELD = "h-7 w-full min-w-0 border border-gray-300 bg-white px-1.5 text-xs dark:border-gray-600 dark:bg-gray-900";
const BUTTON = "h-7 border border-gray-300 px-2 text-xs font-medium hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800";

/** One's own units, kept in this browser. */
export function myUnits(): CatalogEntry[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? (list as CatalogEntry[]).filter((e) => e && typeof e.id === "string" && e.custom && KINDS[e.kind]) : [];
  } catch {
    return [];
  }
}

/** One of one's own units kept (one of « Mes caissons »…), the one of its name updated; its version, or 0 if it could not be kept. */
export function addMyUnit(entry: CatalogEntry): number {
  const kept = withOwnKept(myUnits(), entry);
  return save(kept.list) ? kept.version : 0;
}

/** What is said once kept: added, or updated (and that the units placed are left as they were). */
export const keptMessage = (name: string, version: number, added: string): string =>
  version > 1 ? `« ${name} » mis à jour dans vos meubles (version ${version}) ; les meubles déjà posés restent comme ils étaient.` : added;

function save(list: CatalogEntry[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** One's own unit updated: the units, or the caissons, put from it made again as it is now, in one undo step. */
export async function applyOwnUnit(editor: Editor, entry: CatalogEntry): Promise<void> {
  const made = entry.caisson ? withOwnCaissonsApplied(editor.doc, entry) : withOwnApplied(editor.doc, entry);
  if (typeof made === "string") return editor.notify(made, "error");
  await editor.change(made.doc);
  const done = entry.caisson ? `Les caissons « ${entry.name} » posés sont refaits comme lui (Ctrl+Z pour revenir).` : `Les meubles « ${entry.name} » posés sont refaits comme lui ; ce que vous y aviez réglé reste.`;
  editor.notify([done, ...made.problems].join(" "), made.problems.length ? "info" : "success");
}

/** « ↻ » on `e` when units of the document were put from an earlier version of it; null otherwise. */
export function ownApplyButton(doc: CadDocument, e: CatalogEntry, apply: (e: CatalogEntry) => void): HTMLElement | null {
  const old = e.caisson ? ownCaissonsOld(doc, e) : ownPlacedOld(doc, e);
  if (!old) return null;
  const s = old > 1 ? "s" : "";
  // A caisson is made again whole: what was changed in it by hand goes with the old one.
  const button = el("button", { type: "button", class: `${BUTTON} w-7 px-0`, "data-own-apply": e.id, "aria-label": `Appliquer « ${e.name} » aux ${old} meuble${s} posé${s}`, title: e.caisson ? `Refaire les ${old} caisson${s} posé${s} comme lui (ce qui y a été changé à la main est remplacé)` : `Appliquer aux ${old} meuble${s} posé${s}` }, "↻");
  button.addEventListener("click", () => apply(e));
  return button;
}

interface Host {
  doc(): CadDocument;
  unit(): DisplayUnit;
  selected(): CabinetFeature | null;
  add(entry: CatalogEntry): void;
  /** The units put from it made again as it is now. */
  apply(entry: CatalogEntry): void;
  notify(message: string, kind: "success" | "error" | "info"): void;
  refresh(): void;
}

/** What is being typed, kept across redraws of the panel. */
let draft: Omit<CatalogEntry, "id" | "custom"> = { name: "", kind: "base", width: 600, height: KINDS.base.height, depth: KINDS.base.depth, plinth: KINDS.base.plinth, layout: "door", drawers: 3, shelves: 1 };
let open = false;
/** The name typed for the cabinet chosen, by its id: kept under it (a name of the list: updated; another: a new one). */
let named: { id: string; name: string } | null = null;

export function myUnitsSection(host: Host): HTMLElement {
  const unit = host.unit();
  const list = myUnits();
  const keep = (next: CatalogEntry[], message: string) => {
    if (!save(next)) return host.notify("Impossible d'enregistrer la liste dans ce navigateur.", "error");
    host.notify(message, "success");
    host.refresh();
  };
  const keepOne = (e: CatalogEntry, added: string) => {
    const version = addMyUnit(e);
    if (!version) return host.notify("Impossible d'enregistrer la liste dans ce navigateur.", "error");
    host.notify(keptMessage(e.name, version, added), "success");
    host.refresh();
  };
  const rows = list.map((e) => {
    const put = el("button", { type: "button", class: `${BUTTON} min-w-0 flex-1 truncate text-left`, "data-own-unit": e.id, title: `Ajouter « ${e.name} » dans la cuisine` }, `${e.name}${(e.version ?? 1) > 1 ? ` · v${e.version}` : ""} · ${formatLength(e.width, unit)} × ${formatLength(e.height ?? KINDS[e.kind].height, unit)}`);
    put.addEventListener("click", () => host.add(e));
    const drop = el("button", { type: "button", class: `${BUTTON} w-7 px-0`, "aria-label": `Retirer « ${e.name} » de ma liste` }, "✕");
    drop.addEventListener("click", () => keep(myUnits().filter((x) => x.id !== e.id), `« ${e.name} » retiré de vos meubles.`));
    // Units put from an earlier version of it: made again as it is now.
    const apply = ownApplyButton(host.doc(), e, host.apply);
    return el("div", { class: "flex gap-1" }, put, apply, drop);
  });
  const selected = host.selected();
  const made = selected ? entryFromCabinet(host.doc(), selected) : null;
  if (selected && named?.id !== selected.id) named = { id: selected.id, name: made!.name };
  const picked = made && named ? { ...made, name: named.name.trim() || made.name } : null;
  // Under a name of the list: that one is updated, as it is now; under another: kept as a new one.
  const label = (p: CatalogEntry) => (ownNamed(list, p.name) ? `Mettre à jour « ${p.name} » dans ma liste` : `Garder « ${p.name} » comme nouveau`);
  const fromSelection = picked ? el("button", { type: "button", class: `${BUTTON} w-full truncate`, "data-own-from-selection": "" }, label(picked)) : null;
  // Under the name as typed now.
  const now = () => ({ ...made!, name: named!.name.trim() || made!.name });
  fromSelection?.addEventListener("click", () => keepOne(now(), `« ${now().name} » est dans vos meubles.`));
  const name = picked ? el("input", { type: "text", maxlength: "60", class: FIELD, value: named!.name, "aria-label": "Nom du meuble gardé", title: "Le nom d'un de vos meubles le met à jour ; un autre nom le garde comme nouveau." }) : null;
  name?.addEventListener("keydown", (k) => k.stopPropagation());
  name?.addEventListener("input", () => {
    named = { id: named!.id, name: name.value };
    if (fromSelection) fromSelection.textContent = label(now());
  });
  const toggle = el("button", { type: "button", class: `${BUTTON} w-full`, "aria-expanded": String(open) }, open ? "Fermer le formulaire" : "＋ Décrire un nouveau meuble");
  toggle.addEventListener("click", () => ((open = !open), host.refresh()));
  return el(
    "section",
    { class: "space-y-1.5", "data-my-units": "" },
    el("h3", { class: "font-semibold text-gray-500 uppercase" }, "Mes meubles"),
    ...(rows.length ? rows : [el("p", { class: "text-2xs text-gray-500" }, "Aucun pour l'instant : décrivez-en un, ou reprenez le caisson sélectionné.")]),
    name,
    fromSelection,
    toggle,
    open ? form(host, unit, (e) => keepOne(e, `« ${e.name} » est dans vos meubles ; un clic le pose dans la cuisine.`)) : null,
  );
}

function form(host: Host, unit: DisplayUnit, done: (e: CatalogEntry) => void): HTMLElement {
  const stop = (input: HTMLElement) => input.addEventListener("keydown", (k) => k.stopPropagation());
  const line = (label: string, input: HTMLElement) => el("label", { class: "grid grid-cols-[6.5rem_1fr] items-center gap-1" }, el("span", { class: "text-gray-600 dark:text-gray-300" }, label), input);
  const length = (label: string, key: "width" | "height" | "depth" | "plinth") => {
    const input = el("input", { type: "number", step: "any", min: "0", class: FIELD, value: String(Number(toDisplay(draft[key] ?? 0, unit).toFixed(2))), "aria-label": label });
    stop(input);
    input.addEventListener("change", () => (draft = { ...draft, [key]: fromDisplay(Number(input.value), unit) }));
    return line(`${label} (${unit})`, input);
  };
  const count = (label: string, key: "shelves" | "drawers") => {
    const input = el("input", { type: "number", step: "1", min: "0", class: FIELD, value: String(draft[key] ?? 0), "aria-label": label });
    stop(input);
    input.addEventListener("change", () => (draft = { ...draft, [key]: Math.max(0, Math.round(Number(input.value))) }));
    return line(label, input);
  };
  const name = el("input", { type: "text", maxlength: "60", class: FIELD, value: draft.name, placeholder: "Bas poubelle 450", "aria-label": "Nom du meuble" });
  stop(name);
  name.addEventListener("input", () => (draft = { ...draft, name: name.value }));
  const kind = el("select", { class: FIELD, "aria-label": "Sorte de meuble" }, ...(["base", "wall", "tall"] as const).map((k) => el("option", { value: k, selected: draft.kind === k }, KINDS[k].label.replace(/^Meubles /, "").replace(/^./, (c) => c.toUpperCase()))));
  // A new sort: its usual height, depth and plinth.
  kind.addEventListener("change", () => {
    const k = kind.value as UnitKind;
    draft = { ...draft, kind: k, height: KINDS[k].height, depth: KINDS[k].depth, plinth: KINDS[k].plinth };
    host.refresh();
  });
  const fronts = el("select", { class: FIELD, "aria-label": "Façades" }, ...([["door", "Une porte"], ["doors", "Deux portes"], ["drawers", "Tiroirs"], ["none", "Aucune (niche, électroménager)"]] as const).map(([v, t]) => el("option", { value: v, selected: draft.layout === v }, t)));
  fronts.addEventListener("change", () => ((draft = { ...draft, layout: fronts.value as CatalogEntry["layout"] }), host.refresh()));
  const ok = el("button", { type: "button", class: "h-8 w-full btn-accent px-3 text-xs font-medium" }, "Ajouter à ma liste");
  ok.addEventListener("click", () => {
    const made = customEntry(draft);
    if (typeof made === "string") return host.notify(made, "error");
    open = false;
    draft = { ...draft, name: "" };
    done(made);
  });
  return el(
    "div",
    { class: "space-y-1 border border-gray-200 p-1.5 dark:border-gray-700", "data-own-form": "" },
    line("Nom", name),
    line("Sorte", kind),
    length("Largeur", "width"),
    length("Hauteur", "height"),
    length("Profondeur", "depth"),
    length("Socle", "plinth"),
    line("Façades", fronts),
    draft.layout === "drawers" ? count("Tiroirs", "drawers") : null,
    count("Étagères", "shelves"),
    ok,
  );
}
