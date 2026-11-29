/** Caisson « sur pieds » : ses pieds sont posés à l'OK, sous lui. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("Caisson sur pieds : Terminer le garde avec ses pieds réglables", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  const api = await newProject(page, "zz-pieds");
  const tool = page.getByRole("dialog", { name: "Caisson" });
  await click(page, '[data-action="cabinet"]');
  await tool.getByRole("combobox", { name: "Modèle" }).selectOption("base");
  await tool.getByRole("combobox", { name: "Construction" }).selectOption("sides-to-bottom");
  await expect(tool.getByText("sont posés dessous à l'OK")).toBeVisible();
  // The socle is the feet's height, set here.
  await tool.getByRole("textbox", { name: "Hauteur des pieds" }).fill("10");
  await tool.getByRole("textbox", { name: "Hauteur des pieds" }).press("Enter");
  await page.waitForTimeout(900);
  await tool.getByRole("button", { name: "Terminer", exact: true }).click();
  await page.keyboard.press("Control+s");
  await expect(page.locator('[data-ref="status-save"]')).toHaveText("Enregistré", { timeout: 30_000 });
  const project = await page.evaluate(async (url) => (await fetch(url, { headers: { Accept: "application/json" } })).json(), api);
  const features = project.document.features as { id: string; type: string; feetOf?: string; parts?: { radius?: number }[] }[];
  const cabinet = features.find((f) => f.type === "cabinet")!;
  const feet = features.filter((f) => f.type === "trim" && f.feetOf === cabinet.id);
  expect(feet).toHaveLength(1);
  expect(feet[0]!.parts!.length).toBeGreaterThanOrEqual(4);
  expect((feet[0]!.parts as unknown as { from: number[]; to: number[] }[]).every((p) => p.to[2]! - p.from[2]! === 100)).toBe(true);
  expect(errors).toEqual([]);
});
