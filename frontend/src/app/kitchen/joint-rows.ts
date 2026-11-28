/**
 * Sous « À revoir » du linéaire : les joints des tiroirs de deux voisins qui ne tombent pas juste, et « Aligner »
 * (document/front-joints.ts) ; un appareil qui ne tient plus dans son meuble, et le modèle qui tient (document/appliance-fit.ts).
 */
import { brokenJoints, runDrawers, withDrawersAs } from "../../document/front-joints";
import { misfits, withApplianceModel } from "../../document/appliance-fit";
import { el } from "../../ui/dom";
import type { Editor } from "../editor";

export function jointRows(editor: Editor, planId: string, runId: string): HTMLElement[] {
  return brokenJoints(runDrawers(editor.doc, planId, runId)).map(({ a, b, off }) => {
    const go = el("button", { type: "button", class: "ml-2 border border-amber-400 px-1.5 text-xs hover:bg-amber-100 dark:hover:bg-amber-900", "data-align-joints": b.item }, `Aligner sur « ${a.name} »`);
    go.addEventListener("click", () => {
      const made = withDrawersAs(editor.doc, a, b);
      if (typeof made === "string") return editor.notify(made, "info");
      void editor.change(made).then(() => editor.notify(`Les tiroirs de « ${b.name} » ont maintenant les joints de « ${a.name} ».`, "success"));
    });
    return el("p", { class: "text-amber-900 dark:text-amber-100", "data-broken-joints": "" }, `Les joints des tiroirs de « ${a.name} » et « ${b.name} » sont décalés de ${off} mm : la ligne casse.`, go);
  });
}

/** The appliances too wide for their unit now, with the model that fits (a click takes it, for one put by hand). */
export function misfitRows(editor: Editor, planId: string, runId: string): HTMLElement[] {
  return misfits(editor.doc, planId, runId).map((m) => {
    const cm = (mm: number) => `${Math.round(mm / 10)} cm`;
    const text = `« ${m.appliance.name} » (${cm(m.appliance.width)}) ne tient plus dans son meuble de ${cm(m.unitWidth)}${m.fit ? ` : ${m.planned ? "changez ce meuble sur la bande, ou prenez" : "prenez"} « ${m.fit.name} » de ${cm(m.fit.size[0])}.` : " : aucun modèle de sa famille n'y tient."}`;
    const take = m.fit && !m.planned ? el("button", { type: "button", class: "ml-2 border border-amber-400 px-1.5 text-xs hover:bg-amber-100 dark:hover:bg-amber-900", "data-take-fit": m.appliance.id }, "Prendre ce modèle") : null;
    take?.addEventListener("click", () => {
      const made = withApplianceModel(editor.doc, m);
      if (typeof made === "string") return editor.notify(made, "info");
      void editor.change(made).then(() => editor.notify(`« ${m.appliance.name} » remplacé par « ${m.fit!.name} » de ${cm(m.fit!.size[0])}.`, "success"));
    });
    return el("p", { class: "text-amber-900 dark:text-amber-100", "data-misfit": m.appliance.id }, text, take);
  });
}
