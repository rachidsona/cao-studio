/**
 * La barre d'un plan de travail, d'une plinthe ou d'un fileur d'un plan de cuisine, choisi seul dans la 3D, en bas de la
 * vue comme celle du caisson : ses réglages de ce mur, tapés là (Entrée), la cuisine refaite (document/trim-settings.ts).
 * Plan de travail : son épaisseur, ses retours aux bouts libres, l'ôter de ce mur. Plinthe : sa hauteur, son retrait,
 * l'ôter de ce mur. Fileur posé : sa largeur.
 */
import { trimOf, withTrimSet, type TrimField } from "../../document/trim-settings";
import { bodyOrigin } from "../../document/operations";
import { featureOfBody } from "../../document/types";
import { fromDisplay, parseNumber, toDisplay, trim, UNIT_LABELS } from "../../measurements/units";
import { el } from "../../ui/dom";
import type { Viewport } from "../../viewport/viewport";
import type { Editor } from "../editor";

const FIELD = "h-6 w-16 border border-white/30 bg-transparent px-1 text-right font-mono text-white dark:border-gray-400 dark:text-gray-900";
const BUTTON = "h-6 border border-white/30 px-2 text-white hover:bg-white/10 dark:border-gray-400 dark:text-gray-900 dark:hover:bg-gray-200";

export function bindTrimBar(viewport: Viewport, editor: Editor): void {
  const container = viewport.renderer.domElement.parentElement as HTMLElement;
  const bar = el("div", { class: "absolute right-2 bottom-2 left-2 z-20 mx-auto hidden w-fit max-w-full items-center gap-2 overflow-x-auto whitespace-nowrap border border-white/10 bg-gray-900/85 px-2 py-1 text-xs text-white shadow-lg backdrop-blur dark:bg-gray-100/90 dark:text-gray-900", "data-trim-bar": "", role: "toolbar", "aria-label": "Finition sélectionnée" });
  bar.addEventListener("pointerdown", (event) => event.stopPropagation());
  container.append(bar);
  const apply = (field: TrimField, value: number | boolean, of: NonNullable<ReturnType<typeof trimOf>>) => {
    const made = withTrimSet(editor.doc, of, field, value);
    if (typeof made === "string") return editor.notify(made, "error");
    void editor.change(made);
  };
  const show = (bodyId: string | null) => {
    bar.replaceChildren();
    const of = bodyId ? trimOf(editor.doc, featureOfBody(bodyOrigin(editor.doc, bodyId))) : null;
    bar.classList.toggle("hidden", !of);
    bar.classList.toggle("flex", !!of);
    if (!of) return;
    const unit = editor.unit;
    const size = (label: string, field: TrimField, mm: number) => {
      const input = el("input", { type: "text", inputmode: "decimal", class: FIELD, value: trim(toDisplay(mm, unit), 4), "aria-label": `${label} (${UNIT_LABELS[unit]})`, [`data-trim-${field}`]: "" });
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        const typed = parseNumber(input.value);
        if (event.key === "Enter" && typed !== null && typed >= 0) apply(field, fromDisplay(typed, unit), of);
      });
      return el("label", { class: "flex items-center gap-1" }, label, input);
    };
    const toggle = (label: string, field: TrimField, value: boolean) => {
      const b = el("button", { type: "button", class: BUTTON, [`data-trim-${field}`]: "" }, label);
      b.addEventListener("click", () => apply(field, value, of));
      return b;
    };
    bar.append(el("span", { class: "max-w-56 shrink-0 truncate font-semibold" }, of.name));
    if (of.kind === "worktop") bar.append(size("Épaisseur", "thickness", of.thickness), toggle(of.ends ? "Sans retours aux bouts" : "Retours aux bouts libres", "ends", !of.ends), toggle("Ôter de ce mur", "off", true));
    else if (of.kind === "kick") bar.append(size("Hauteur", "height", of.height), size("Retrait", "back", of.back), toggle("Ôter de ce mur", "off", true));
    else bar.append(size("Largeur", "width", of.width));
  };
  const selected = viewport.onSelectionChange;
  viewport.onSelectionChange = (selection) => {
    selected(selection);
    show(selection.bodies.length === 1 && !viewport.inSketch ? (selection.bodies[0] as string) : null);
  };
}
