/**
 * La main ouverte sur le caisson choisi, au survol : il se prend par lui-même (app/cabinet-drag.ts) ; la main fermée
 * pendant qu'on le porte (app.css, [data-carrying]).
 */
import type { Viewport } from "../viewport/viewport";

/** The pointer an open hand over `bodies()` (none: as it was), looked at once a frame at most. */
export function bindOpenHand(viewport: Viewport, bodies: () => string[]): void {
  const canvas = viewport.renderer.domElement;
  let waiting = 0;
  canvas.addEventListener("pointermove", (event) => {
    if (waiting || event.buttons) return;
    waiting = requestAnimationFrame(() => {
      waiting = 0;
      const own = bodies();
      if (own.length && own.includes(viewport.pickFace(event)?.bodyId ?? "")) canvas.style.cursor = "grab";
      else if (canvas.style.cursor === "grab") canvas.style.cursor = "";
    });
  });
}
