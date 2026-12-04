import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const answers = (page: Page) => page.getByRole("region", { name: "Respostas" });

async function pick(page: Page, title: string) {
  await page.getByRole("button", { name: title }).click();
  await expect(page.getByRole("heading", { name: `Foto escolhida: ${title}` })).toBeFocused();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("reads an example photo, says how sure it is and answers follow-ups", async ({ page }) => {
  await pick(page, "Conta de luz");
  await page.getByRole("button", { name: "Ler texto" }).click();

  await expect(answers(page)).toContainText("Total a pagar: 187 reais e 43 centavos.");
  await expect(answers(page)).toContainText("Certeza média");
  await expect(answers(page)).toContainText("parte do código de barras está escondida pela dobra.");
  // The confidence line is turned into the indicator, never shown as prose.
  await expect(answers(page)).not.toContainText("Certeza: média");

  await page.getByRole("button", { name: "Dá para pagar pelo código de barras?" }).click();
  await expect(answers(page)).toContainText("Não use o código de barras desta foto.");
  await expect(answers(page)).toContainText("Certeza baixa: confira");

  await page.getByRole("textbox", { name: "Sua pergunta" }).fill("De que cor é a mesa?");
  await page.getByRole("button", { name: "Perguntar", exact: true }).click();
  await expect(answers(page)).toContainText("só as perguntas sugeridas têm resposta");
  await expect(answers(page).getByRole("listitem")).toHaveCount(3);
});

test("announces by sentence, not by word", async ({ page }) => {
  await pick(page, "Caixa de remédio");
  await page.getByRole("button", { name: "Descrever" }).click();
  await expect(answers(page)).toContainText("Certeza alta");
  const polite = page.locator('[aria-live="polite"]');
  // The last announcement is whole sentences plus the end of the answer.
  await expect(polite).toContainText("Fim da resposta.");
  await expect(polite).not.toHaveText(/^\S+$/);
});

test("stops an answer without marking how sure it was", async ({ page }) => {
  await pick(page, "Placa de ponto de ônibus");
  await page.getByRole("button", { name: "Descrever" }).click();
  await page.getByRole("button", { name: "Parar" }).click();
  await expect(page.getByRole("button", { name: "Parar" })).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(answers(page)).not.toContainText("Certeza");
});

test("keeps the settings on this device", async ({ page }) => {
  await page.locator("summary", { hasText: "Ajustes" }).click();
  await page.getByRole("checkbox", { name: "Texto maior" }).check();
  await expect(page.locator("html")).toHaveCSS("font-size", "20px");
  await page.reload();
  await expect(page.locator("html")).toHaveCSS("font-size", "20px");
  await page.locator("summary", { hasText: "Ajustes" }).click();
  await expect(page.getByRole("checkbox", { name: "Texto maior" })).toBeChecked();
});

test("with the camera, reads text on the phone and asks before downloading the model", async ({ page }) => {
  // The vision model is 700 MB: these tests never fetch it.
  await page.route("https://huggingface.co/**", (route) => route.abort());
  await page.locator("summary", { hasText: "Ajustes" }).click();
  await page.getByRole("combobox", { name: "Modo" }).selectOption("device");
  await expect(page.getByRole("button", { name: "Tirar foto" })).toBeVisible();

  await page.locator('input[type="file"][capture]').setInputFiles("public/scenes/conta.png");
  await expect(page.getByRole("heading", { name: "Foto escolhida: Sua foto" })).toBeFocused();
  await expect(page.getByText("sem enviar a foto a nenhum servidor", { exact: false })).toBeVisible();

  // Tesseract, with the files this site serves.
  await page.getByRole("button", { name: "Ler texto" }).click();
  await expect(answers(page)).toContainText("187,43", { timeout: 60_000 });
  await expect(answers(page)).toContainText(/Certeza (alta|média|baixa)/);

  await page.getByRole("button", { name: "Descrever" }).click();
  await expect(page.getByRole("heading", { name: "Modelo para descrever a foto" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Baixar o modelo (700 MB)" })).toBeVisible();

  await page.getByRole("button", { name: "Apagar foto" }).click();
  await expect(page.getByRole("heading", { name: /Foto escolhida/ })).toHaveCount(0);
});

test("refuses a malformed request", async ({ request }) => {
  const response = await request.post("/api/look", { data: { task: "guess" } });
  expect(response.status()).toBe(400);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no axe violations with an answer on screen, ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await pick(page, "Etiqueta de preço com pouca luz");
    await page.getByRole("button", { name: "Ler texto" }).click();
    await expect(answers(page)).toContainText("Certeza baixa");
    await page.locator("summary", { hasText: "Ajustes" }).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

test("does not scroll sideways, even with larger text", async ({ page }) => {
  await page.locator("summary", { hasText: "Ajustes" }).click();
  await page.getByRole("checkbox", { name: "Texto maior" }).check();
  await pick(page, "Conta de luz");
  await page.getByRole("button", { name: "Ler texto" }).click();
  await expect(answers(page)).toContainText("Certeza");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
