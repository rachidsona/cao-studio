/**
 * Plusieurs caissons en Répartition d'un même linéaire choisis ensemble dans la 3D : la place libre de chaque côté du
 * groupe est écrite le long de son mur, comme pour un caisson seul (app/cabinet-drag.ts) ; un clic la fait taper, et
 * tout le groupe glisse d'autant, chacun gardant son écart avec les autres (document/kitchen-moves.ts). 0 : il n'en
 * reste aucune. Le groupe ne sort jamais de la place que le plan laisse à chacun.
 */
import type { CadDocument, Vec3 } from "../../document/types";
import type { Viewport } from "../../viewport/viewport";
import { around, bodyBox } from "../cabinet-stick";
import { editValue } from "../dim-editor";
import type { Editor } from "../editor";
import { heldAsCabinet, heldBodies, heldSlid, selectedHelds, type Held } from "./held-drag";
import { cabinetAxes } from "../../document/kitchen-catalog";
import { RoomLabels, roomLabelsAround } from "./room-labels";
import { planRoom, unitOfDrag } from "./unit-drop";

type Box = [Vec3, Vec3];

export function bindGroupSlide(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const labels = new RoomLabels(viewport, "groupRoomLabel");

  /** The group's box along its wall, and how far it may go each way: what the plan leaves the least free of them. */
  const context = (group: Held[]) => {
    const axis = Math.abs(cabinetAxes(heldAsCabinet(group[0]!).rotation ?? 0).along[0]) ? 0 : 1;
    const boxes: Box[] = [];
    let [back, ahead] = [-Infinity, Infinity];
    for (const held of group) {
      const box = around(heldBodies(editor.doc, viewport.displayedBodies, held).map((id) => bodyBox(viewport, id)).filter((b): b is Box => !!b));
      const unit = unitOfDrag(editor.doc, held.sketch.id, held);
      const room = box && unit ? planRoom(editor.doc, unit, box, axis) : null;
      if (!box || !room) return null;
      boxes.push(box);
      back = Math.max(back, room[0] - box[0][axis]!);
      ahead = Math.min(ahead, room[1] - box[1][axis]!);
    }
    const box = around(boxes);
    return box ? { axis, box, back, ahead } : null;
  };

  /** All of the group slid by `by` along its wall, as far as each may go; or why not. */
  const slid = (group: Held[], by: number): CadDocument | string => {
    const c = context(group);
    if (!c) return "Ces caissons ne sont plus sur leur linéaire.";
    const kept = Math.min(Math.max(by, c.back), c.ahead);
    if (Math.abs(kept) < 0.5) return "Ces caissons ne peuvent pas aller plus loin de ce côté.";
    const delta: Vec3 = [0, 0, 0];
    delta[c.axis] = kept;
    return group.reduce((doc, held) => heldSlid(doc, held, delta), editor.doc);
  };

  const show = () => {
    const group = root.dataset.tool || root.dataset.mode !== "model" ? null : selectedHelds(editor.doc, editor.picked.selection.bodies);
    const c = group ? context(group) : null;
    if (!group || !c) return labels.hide();
    const room: [number, number] = [c.box[0][c.axis]! + c.back, c.box[1][c.axis]! + c.ahead];
    labels.show(roomLabelsAround(c.box, [0, 0, 0], c.axis, room, editor.unit, (side, free, event) => {
      // What stays free on the left grows: they go right; 0: none left, against what is there.
      editValue(editor, event.currentTarget as HTMLElement, free, (mm) => slid(group, (mm - free) * (side === 0 ? 1 : -1)), undefined, true);
    }));
  };

  editor.afterRender(show);
}
