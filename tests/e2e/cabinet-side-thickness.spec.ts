/** Un caisson aux côtés de 30 mm et aux étagères de 25 mm : réglé dans l'outil Caisson, gardé par le document. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const SHOTS = process.env.SHOTS;
const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("Caisson : « Ép. des côtés » et « Ép. des étagères » font une niche à côtés épais", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  const api = await newProject(page, "zz-caisson-cotes-epais");
  await click(page, '[data-action="cabinet"]');
  const tool = page.getByRole("dialog", { name: "Caisson" });
  await tool.getByRole("combobox", { name: "Modèle" }).selectOption("wall");
  await tool.getByRole("combobox", { name: "Portes" }).selectOption("none");
  for (const [label, value] of [["Ép. des côtés", "3"], ["Ép. des étagères", "2,5"]] as const) {
    const field = tool.getByRole("textbox", { name: label });
    await field.fill(value);
    await field.press("Enter");
  }
  await page.waitForTimeout(800);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/caisson-cotes-epais.png` });
  await tool.getByRole("button", { name: "Terminer", exact: true }).click();
  await expect(tool).toHaveCount(0);
  await click(page, '[data-action="view"][data-view="front"]');
  await click(page, '[data-action="fit"]');
  await page.waitForTimeout(1200);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/caisson-cotes-epais-face.png` });
  await page.keyboard.press("Control+s");
  await expect(page.locator('[data-ref="status-save"]')).toHaveText("Enregistré", { timeout: 30_000 });
  const project = await page.evaluate(async (url) => (await fetch(url, { headers: { Accept: "application/json" } })).json(), api);
  const cabinet = (project.document.features as { type: string; sideThickness?: number; shelfThickness?: number }[]).find((f) => f.type === "cabinet");
  expect(cabinet).toMatchObject({ sideThickness: 30, shelfThickness: 25 });
  expect(errors).toEqual([]);
});
