/**
 * Pilotes dans la vue (les « étiquettes de modification » de TopSolid) : quand les pièces d'un seul caisson sont
 * sélectionnées, ses cotes — largeur, hauteur, profondeur, étagères — s'affichent en étiquettes dans la barre du bas de
 * la vue, au-dessus de l'historique (app/cabinet-bar.ts), avec son nom ; un clic en
 * fait un champ, Entrée reconstruit le caisson (une annulation). Un caisson en Répartition d'un Plan de cuisine montre
 * de même sa largeur, sa hauteur (à taper pour un haut) et sa profondeur, le linéaire refait autour de lui. Une cote qui suit un paramètre (« largeur ») change
 * le paramètre, et tout ce qui le suit ; une cote faite d'une formule plus longue est laissée à sa formule. Rien ne
 * s'affiche pendant un outil.
 */
import { cabinetKeptClear } from "../document/cabinet-clear";
import { applyExpressions } from "../document/expressions";
import { bodyOrigin, findFeature, updateFeature } from "../document/operations";
import { featureOfBody, type CabinetFeature } from "../document/types";
import { cabinetProblem } from "../features/cabinet-parts";
import { formatLength, fromDisplay, toDisplay } from "../measurements/units";
import type { Viewport } from "../viewport/viewport";
import { caissonSizes, held as heldAt, withCaissonSized } from "../document/caisson-unit";
import type { CadDocument, SketchFeature } from "../document/types";
import { SPACE_WALL } from "../features/kitchen-run-items";
import { cabinetBar } from "./cabinet-bar";
import { askName } from "./door-menu";
import type { Editor } from "./editor";
import { heldWidened, selectedHeld, selectedLoose, type Held } from "./kitchen/held-drag";
import { partitionOf } from "../document/caisson-follow";

type Key = "width" | "height" | "depth" | "shelves";
const LABELS: Record<Key, string> = { width: "L", height: "H", depth: "P", shelves: "Étagères" };

/** The cabinet whose parts (or fronts) are all the bodies selected, or null. */
export function selectedCabinet(editor: Pick<Editor, "doc" | "picked">): CabinetFeature | null {
  const doc = editor.doc;
  const ids = editor.picked.selection.bodies;
  if (!ids.length) return null;
  const owners = new Set(
    ids.map((id) => {
      const f = doc.features.find((x) => x.id === featureOfBody(bodyOrigin(doc, id)));
      return f?.type === "cabinet" ? f.id : f?.type === "fronts" ? f.cabinet : "";
    }),
  );
  if (owners.size !== 1) return null;
  const id = [...owners][0];
  return doc.features.find((f): f is CabinetFeature => f.id === id && f.type === "cabinet" && !f.suppressed) ?? null;
}

export function bindDrivers(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const bar = cabinetBar(viewport);
  let shown = "";
  // Its name clicked: typed again (the cabinet, or the sketch of a caisson in Répartition), one undo.
  let named: string | null = null;
  bar.name.title = "Cliquez pour le renommer";
  bar.name.style.cursor = "pointer";
  bar.name.dataset.cabinetName = "";
  bar.name.addEventListener("click", () => {
    const id = named;
    const now = id ? findFeature(editor.doc, id)?.name : undefined;
    if (!id || now === undefined) return;
    const { left, top } = bar.name.getBoundingClientRect();
    askName(left, top - 40, now, (name) => {
      const typed = name.trim();
      if (typed && typed !== now) void editor.change(updateFeature(editor.doc, id, (f) => ({ ...f, name: typed })));
    }, { label: "Nom du caisson", attr: "data-cabinet-rename" });
  });
  const clear = () => {
    bar.dims.replaceChildren();
    bar.name.textContent = "";
    named = null;
    bar.refresh();
    shown = "";
  };

  const set = (cabinet: CabinetFeature, key: Key, value: number) => {
    const next = { ...cabinet, [key]: value };
    const problem = cabinetProblem(next);
    if (problem) return editor.notify(problem, "error");
    const formula = cabinet.expressions?.[key]?.trim();
    if (!formula) {
      // Against a wall or a neighbour: slid flush by what it took, or refused with why (document/cabinet-clear.ts).
      const kept = cabinetKeptClear(editor.doc, next);
      if (typeof kept === "string") return editor.notify(kept, "error");
      if (kept !== next) editor.notify(`${cabinet.name} décalé au ras : à cette cote, il entrait dans un mur ou un meuble.`, "info");
      return void editor.change(updateFeature(editor.doc, cabinet.id, () => kept));
    }
    // Driven by a parameter: the parameter changes (and what follows it); by a longer formula: the formula stays.
    const parameter = editor.doc.parameters[formula];
    if (!parameter || parameter.expression) return editor.notify(`Cette cote suit la formule « ${formula} » : changez-la dans Atelier › Paramètres.`, "info");
    const { doc } = applyExpressions({ ...editor.doc, parameters: { ...editor.doc.parameters, [formula]: { ...parameter, value } } });
    void editor.change(doc);
    editor.notify(`Paramètre « ${formula} » : ${key === "shelves" ? value : formatLength(value, editor.unit)}.`, "success");
  };

  /** A dimension in the bar; with `apply`, a click makes it a field. */
  const label = (name: string, value: number, count: boolean, apply?: (v: number) => void) => {
    const span = document.createElement("span");
    span.className = "cad-measure cad-driver";
    span.style.pointerEvents = "auto";
    span.textContent = `${name} ${count ? value : formatLength(value, editor.unit)}`;
    bar.dims.append(span);
    if (!apply) return void (span.title = "Cote du caisson");
    span.title = "Cliquez pour changer la cote";
    span.addEventListener("pointerdown", (e) => e.stopPropagation());
    span.addEventListener("click", (e) => {
      e.stopPropagation();
      const input = document.createElement("input");
      input.type = "number";
      input.step = "any";
      // Typed in place, gone when it loses the focus: no keypad beside it (ui/field-keypads.ts).
      input.dataset.noKeypad = "";
      input.className = "w-20 bg-white px-1 text-right text-xs text-gray-900";
      input.value = String(count ? value : Number(toDisplay(value, editor.unit).toFixed(3)));
      span.replaceChildren(`${name} `, input);
      input.focus();
      input.select();
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        const v = Number(input.value);
        if (ok && Number.isFinite(v)) apply(count ? Math.max(0, Math.round(v)) : fromDisplay(v, editor.unit));
        else show(true);
      };
      input.addEventListener("keydown", (k) => {
        k.stopPropagation();
        if (k.key === "Enter") finish(true);
        if (k.key === "Escape") finish(false);
      });
      input.addEventListener("blur", () => finish(true));
    });
  };

  /** A caisson in Répartition changed: the kitchen made again, or why not. */
  const remade = (made: CadDocument | string | { doc: CadDocument; problems: string[] }) => {
    if (typeof made === "string") return (editor.notify(made, "error"), show(true));
    if ("problems" in made && made.problems.length) editor.notify(made.problems.join(" "), "info");
    void editor.change("problems" in made ? made.doc : made);
  };

  /** Its width, height and depth; the height typed up in the wall row only (below, the run's sets it). */
  const heldLabels = (held: Held) => {
    const sizes = caissonSizes(editor.doc, held.sketch.id);
    const wall = heldAt(editor.doc, held.sketch.id)?.item.model === SPACE_WALL;
    bar.name.textContent = held.sketch.name;
    label("L", held.width, false, (mm) => remade(heldWidened(editor.doc, held, mm)));
    if (!sizes) return;
    label("H", sizes.height, false, wall ? (mm) => remade(withCaissonSized(editor.doc, held.sketch.id, { height: mm })) : undefined);
    label("P", sizes.depth, false, (mm) => remade(withCaissonSized(editor.doc, held.sketch.id, { depth: mm })));
  };

  const show = (force = false) => {
    const cabinet = root.dataset.tool ? null : selectedCabinet(editor);
    const held = cabinet || root.dataset.tool ? null : selectedHeld(editor.doc, editor.picked.selection.bodies);
    const loose = cabinet || held || root.dataset.tool ? null : selectedLoose(editor.doc, editor.picked.selection.bodies);
    if (loose) return looseLabels(loose);
    if (!cabinet && !held) return clear();
    const sizes = held ? caissonSizes(editor.doc, held.sketch.id) : null;
    const key = (cabinet ? JSON.stringify(cabinet) : `${held!.sketch.id}|${held!.sketch.name}|${held!.width}|${sizes?.height}|${sizes?.depth}`) + editor.unit;
    if (key === shown && !force) return;
    clear();
    shown = key;
    named = held ? held.sketch.id : cabinet!.id;
    if (held) heldLabels(held);
    else {
      bar.name.textContent = cabinet!.name;
      for (const k of ["width", "height", "depth", "shelves"] as const) label(LABELS[k], cabinet![k], k === "shelves", (v) => set(cabinet!, k, v));
    }
    bar.refresh();
  };

  /** A caisson in Répartition alone: its name, its width, height and depth — a click opens its Répartition, where they are set. */
  const looseLabels = (sketch: SketchFeature) => {
    const record = partitionOf(sketch);
    const sizes = caissonSizes(editor.doc, sketch.id);
    const key = `loose|${sketch.id}|${sketch.name}|${record?.step.input.length}|${sizes?.height}|${sizes?.depth}|${editor.unit}`;
    if (key === shown || !record || !sizes) return;
    clear();
    shown = key;
    named = sketch.id;
    bar.name.textContent = sketch.name;
    for (const [name, value] of [["L", record.step.input.length], ["H", sizes.height], ["P", sizes.depth]] as const) {
      label(name, value, false);
      const span = bar.dims.lastElementChild as HTMLElement;
      span.title = "Cliquez pour régler ses cotes dans sa Répartition";
      span.addEventListener("click", () => editor.sketches.editOffset(sketch.id, record.id));
    }
    bar.refresh();
  };

  editor.afterRender(() => {
    show();
  });
}
