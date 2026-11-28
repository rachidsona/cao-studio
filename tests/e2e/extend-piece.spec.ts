/** « Prolonger élément » sur une pièce qui n'est ni un caisson ni une Répartition : une plinthe du Plan de cuisine. */
import { expect, test, type Page } from "@playwright/test";
import { newProject, wallsOnly } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("prolonger élément : la face d'une plinthe de cuisine tirée jusqu'au plan d'une autre pièce", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-prolonger-plinthe");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const plan = page.getByRole("dialog", { name: "Plan de cuisine" });
  await plan.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await wallsOnly(plan);
  await plan.getByRole("button", { name: "Créer le plan" }).click();
  await plan.locator('[data-open-run="A"]').click();
  const add = plan.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await plan.locator('[data-add="base-bas-2-portes-1000"]').click();
  await plan.locator("[data-run-close]").click();
  await expect(page.getByText("Mur A aménagé").first()).toBeVisible({ timeout: 60_000 });
  await plan.getByRole("button", { name: "Fermer", exact: true }).click();
  await click(page, '[data-action="view"][data-view="front"]');
  await click(page, '[data-action="fit"]');
  await page.waitForTimeout(1500);

  await click(page, '[data-action="extend-element"]');
  const tool = page.getByRole("dialog", { name: "Prolonger élément" });
  await expect(tool).toContainText("1. Cliquez la face à prolonger");
  // The front of the plinth, under the doors; then the front of the worktop, 10,1 cm before it: the worktop 64 cm deep
  // (KITCHEN_PLAN.depth), its front 4,1 cm past the doors (58 cm caisson, 1,9 cm doors), the plinth 6 cm behind them (KICK_BACK.default).
  await page.mouse.click(430, 735);
  await expect(tool).toContainText("À prolonger : « Plinthe A »");
  // The face chosen stays marked (orange), then the face reached too (blue), until the tool closes.
  const view = page.locator("canvas.cad-view");
  await expect(view).toHaveAttribute("data-chosen", "first");
  await page.mouse.click(470, 596);
  // Shown first, kept by OK.
  await expect(tool.locator("[data-extend-result]")).toContainText(/« Plinthe A » prolongé de 10,1 cm jusqu'à « Plan de travail A », qu'il suivra/);
  await expect(view).toHaveAttribute("data-chosen", "first second");
  // A face of the preview clicked (the plinth already drawn longer): not taken — the preview goes, to click again.
  await page.mouse.click(430, 735);
  await expect(page.getByText("Cette face est celle de l'aperçu").first()).toBeVisible();
  await expect(tool.locator("[data-extend-result]")).toHaveCount(0);
  await expect(tool).toContainText("À prolonger : « Plinthe A »");
  // « Couvrir la face d'arrivée », off by default: ticked, the piece widens to it and its Direction no longer counts.
  const cover = tool.getByLabel("Couvrir la face d'arrivée");
  await expect(cover).not.toBeChecked();
  await expect(tool.getByLabel("Direction")).toBeVisible();
  await cover.check();
  await expect(tool).toContainText("La pièce s'élargit jusqu'aux bords de la face d'arrivée");
  await expect(tool.getByLabel("Direction")).toHaveCount(0);
  await cover.uncheck();
  // « Parallèle à une face »: a face clicked to slide along; the front of the worktop, parallel to the plinth's, is refused.
  await tool.getByLabel("Direction").selectOption("parallel");
  await expect(tool).toContainText("Cliquez la face à longer");
  await page.mouse.click(470, 596);
  await expect(tool).toContainText("Cette face est parallèle à celle à prolonger");
  await tool.getByLabel("Direction").selectOption("normal");
  await expect(tool.locator("[data-extend-result]")).toContainText(/prolongé de 10,1 cm/);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/prolonger-faces-marquees.png` });
  await expect(tool.locator("[data-extend-ok]")).toBeEnabled({ timeout: 30_000 });
  await tool.locator("[data-extend-ok]").click();
  await expect(page.getByText(/« Plinthe A » prolongé de 10,1 cm jusqu'à « Plan de travail A »/).first()).toBeVisible();
  // Kept: the tool is there afresh for another element; « Terminer » closes it.
  await expect(tool).toBeVisible();
  await tool.getByRole("button", { name: "Terminer", exact: true }).click();
  await expect(tool).toHaveCount(0);
  await expect(view).toHaveAttribute("data-chosen", "");
  // An operation on the plinth, to change or take away like any other.
  await expect(page.getByRole("textbox", { name: "Nom", exact: true })).toHaveValue("Prolongement 1");
  await expect(page.getByLabel(/^Distance/).first()).toHaveValue("10,1");
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-ref="status-recompute"]')).not.toContainText("erreur");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/prolonger-plinthe.png` });
  expect(errors).toEqual([]);
});

test("prolonger élément : l'étagère d'un caisson se prolonge seule par défaut, le caisson entier au choix", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-prolonger-etagere");
  await click(page, '[data-action="cabinet"]');
  await page.waitForTimeout(600);
  const box = (await page.locator("canvas.cad-view").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(600);
  const close = page.getByRole("button", { name: "Fermer", exact: true }).first();
  if (await close.isVisible()) await close.click();
  await page.waitForTimeout(1200);
  await click(page, '[data-action="view"][data-view="front"]');
  await click(page, '[data-action="fit"]');
  await page.waitForTimeout(800);
  await click(page, '[data-action="extend-element"]');
  const tool = page.getByRole("dialog", { name: "Prolonger élément" });
  await expect(tool).toContainText("1. Cliquez la face à prolonger");
  // The front edge of its shelf: looked for up and down the middle of the view.
  let found = false;
  for (const dy of Array.from({ length: 61 }, (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4)) {
    // A piece clicked first takes the next click as the face to reach: started again each time.
    const again = tool.getByRole("button", { name: "Recommencer" });
    if (await again.count()) await again.click();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + dy);
    await page.waitForTimeout(200);
    if (/À prolonger : « [^»]*Étagère/.test((await tool.textContent()) ?? "")) {
      found = true;
      break;
    }
  }
  expect(found).toBe(true);
  const what = tool.getByLabel("Prolonger", { exact: true });
  await expect(what).toHaveValue("piece");
  await expect(tool).toContainText(/À prolonger : « .*Étagère 1 »/);
  await expect(tool.locator("[data-extend-ok]")).toBeDisabled();
  // The whole cabinet, if asked.
  await what.selectOption("whole");
  await expect(tool).toContainText(/À prolonger : « Caisson 1 »/);
  expect(errors).toEqual([]);
});
