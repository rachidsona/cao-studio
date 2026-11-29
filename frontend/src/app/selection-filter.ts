/**
 * Selection filter of the 3D model toolbar (Auto / Faces / Arêtes / Points / Corps / Meuble entier):
 * what a click selects. « Meuble entier » picks bodies, then the whole unit of the one clicked (app/select-whole.ts); clicked
 * again, it is off (« Auto »). The choice is remembered per browser. The "Fenêtre" button
 * makes a drag draw a selection window instead of turning the view.
 */
import type { SelectionFilter, Viewport } from "../viewport/viewport";

const KEY = "cao-studio:selection-filter";
const FILTERS: ReadonlySet<string> = new Set(["auto", "face", "edge", "vertex", "body", "whole"]);
type Filter = SelectionFilter | "whole";

function stored(): Filter {
  try {
    const value = localStorage.getItem(KEY);
    return value && FILTERS.has(value) ? (value as Filter) : "auto";
  } catch {
    return "auto";
  }
}

export function bindSelectionFilter(root: HTMLElement, viewport: Viewport): void {
  let current: Filter = "auto";
  const apply = (filter: Filter) => {
    current = filter;
    viewport.selectionFilter = filter === "whole" ? "body" : filter;
    if (filter === "whole") root.dataset.selectWhole = "";
    else delete root.dataset.selectWhole;
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-select-filter]")) {
      button.setAttribute("aria-pressed", String(button.dataset.selectFilter === filter));
    }
  };
  root.addEventListener("click", (event) => {
    const windowButton = (event.target as HTMLElement).closest<HTMLElement>("[data-select-window]");
    if (windowButton) {
      viewport.windowSelect = !viewport.windowSelect;
      windowButton.setAttribute("aria-pressed", String(viewport.windowSelect));
      return;
    }
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-select-filter]");
    const clicked = button?.dataset.selectFilter;
    if (!clicked || !FILTERS.has(clicked)) return;
    // « Meuble entier » clicked again: off, back to « Auto ».
    const filter = clicked === "whole" && current === "whole" ? "auto" : clicked;
    // A different filter starts a fresh selection (faces and bodies are not mixed).
    if (filter !== current) viewport.clearSelection();
    apply(filter as Filter);
    try {
      localStorage.setItem(KEY, filter);
    } catch {
      // Private mode: the choice simply is not remembered.
    }
  });
  apply(stored());
}
