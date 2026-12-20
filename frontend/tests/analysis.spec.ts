import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const samples = [
  ["Percakapan", "normal", "Normal"],
  ["Penawaran", "promotion", "Promosi"],
  ["Hadiah", "fraud", "Terindikasi Penipuan"],
] as const;

test("halaman analisis menampilkan prediksi asli tanpa grafik", async ({ page }) => {
  await page.goto("/analisis");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByText("Grafik eksplorasi lengkap", { exact: true })).toHaveCount(0);
  const result = page.getByTestId("result");
  await expect(result).toHaveCount(0);

  for (const [example, state, label] of samples) {
    await page.getByRole("button", { name: example, exact: true }).click();
    const response = page.waitForResponse((item) => item.url().endsWith("/api/predict"));
    await page.getByRole("button", { name: "Analisis pesan" }).click();
    expect((await response).status()).toBe(200);
    await expect(result).toHaveAttribute("data-state", state);
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeFocused();
    await expect(result.getByRole("heading", { name: "Langkah yang disarankan" })).toBeVisible();
    await result.getByText("Mengapa model memilih kategori ini?").click();
    await expect(result.getByRole("table")).toBeVisible();
    await page.getByRole("button", { name: "Periksa pesan lain" }).click();
    await expect(page.getByLabel("Isi pesan")).toBeFocused();
    await expect(page.getByLabel("Isi pesan")).toHaveValue("");
    await expect(result).toHaveCount(0);
  }
});

test("validasi, status permintaan, kegagalan layanan, dan coba lagi", async ({ page, request }) => {
  await page.goto("/analisis");
  const form = page.getByRole("form", { name: "Analisis pesan" });
  const input = page.getByLabel("Isi pesan");
  await input.fill("   ");
  await expect(page.getByRole("button", { name: "Analisis pesan" })).toBeDisabled();
  await input.fill("a".repeat(2001));
  await expect(form.getByRole("alert")).toContainText("melebihi");
  expect((await request.post("/api/predict", { data: { text: "  " } })).status()).toBe(422);

  await page.getByRole("button", { name: "Hadiah", exact: true }).click();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/predict", async (route) => {
    await gate;
    await route.fulfill({ status: 503, json: { code: "unavailable", message: "Layanan analisis belum tersedia." } });
  });
  await page.getByRole("button", { name: "Analisis pesan" }).click();
  await expect(form.getByRole("status")).toContainText("Sedang menganalisis");
  release();
  await expect(form.getByRole("alert")).toContainText("belum tersedia");
  await page.unroute("**/api/predict");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("heading", { name: "Terindikasi Penipuan" })).toBeVisible();
});

test("navigasi mobile, konten pendukung, dan aksesibilitas", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations).toEqual([]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("form", { name: "Analisis pesan" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Analisis SMS", exact: true })).toBeInViewport();
  for (const [link, section, heading] of [
    ["Dataset", "dataset", "Dataset SMS"], ["Performa", "performa", "Performa model"],
    ["Cara kerja", "cara-kerja", "Dari SMS ke prediksi"], ["Tentang & privasi", "tentang", "Tentang dan privasi"],
  ]) {
    await page.getByRole("link", { name: link, exact: true }).click();
    await expect(page).toHaveURL(new RegExp("/#" + section + "$"));
    const region = page.locator("#" + section);
    await expect(region.getByRole("heading", { level: 2, name: heading, exact: true })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    if (link === "Performa") await expect(region.getByRole("table").first().getByText("94,74%")).toBeVisible();
  }
  await page.getByRole("link", { name: "Analisis", exact: true }).click();
  await expect(page).toHaveURL(/\/analisis$/);
  await expect(page.getByLabel("Isi pesan")).toBeInViewport();
  await expect(page.getByRole("form", { name: "Analisis pesan" })).toBeVisible();
  await expect(page.getByRole("link", { name: "SpamGuard", exact: true })).toBeVisible();
});

test("landing menampilkan 3D di atas dan galeri grafik tetap dapat dibuka", async ({ page }) => {
  await page.goto("/");
  const plotSummary = page.getByText("Eksplorasi 3D", { exact: true });
  const explorer = page.getByTestId("dataset-plot");
  await expect(explorer.locator("canvas")).toBeInViewport();
  await page.getByRole("link", { name: "Lihat grafik dataset", exact: true }).click();
  await expect(page).toHaveURL(/\/#dataset$/);
  const gallery = page.locator("details").filter({ hasText: "Grafik eksplorasi lengkap" });
  await expect(gallery).toHaveAttribute("open", "");
  await expect(gallery.getByRole("img")).toHaveCount(4);
  await gallery.getByRole("img").first().scrollIntoViewIfNeeded();
  await expect.poll(() => gallery.getByRole("img").first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await gallery.getByText("Grafik eksplorasi lengkap", { exact: true }).click();
  await expect(gallery.getByRole("img")).toHaveCount(0);
  await gallery.getByText("Grafik eksplorasi lengkap", { exact: true }).click();
  await expect(gallery.getByRole("img")).toHaveCount(4);
  await expect(explorer.locator("canvas")).toBeVisible();
  await expect(explorer.getByRole("status")).toHaveText("1.143 SMS ditampilkan.");
  await explorer.getByRole("button", { name: "Penipuan", exact: true }).click();
  await expect(explorer.getByRole("status")).toHaveText("335 SMS ditampilkan.");
  await explorer.getByRole("button", { name: "Tampak depan" }).click();
  await expect(explorer.getByRole("button", { name: "Tampak depan" })).toHaveAttribute("aria-pressed", "true");
  await expect(explorer.locator("canvas")).toBeVisible();
  await plotSummary.click();
  await expect(explorer.locator("canvas")).toHaveCount(0);
  await plotSummary.click();
  await expect(explorer.locator("canvas")).toBeVisible();
  await page.goto("/dataset#eksplorasi-3d");
  await expect(page).toHaveURL(/\/#eksplorasi-3d$/);
  await expect(plotSummary).toBeInViewport();
  await page.getByRole("link", { name: "Analisis SMS", exact: true }).click();
  await expect(page).toHaveURL(/\/analisis$/);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator(".research-figure")).toHaveCount(0);
});

test("ringkasan dataset dan analisis tetap tersedia tanpa WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, options?: unknown) {
        if (type.startsWith("webgl")) return null;
        return Reflect.apply(getContext, this, [type, options]);
      },
    });
  });
  await page.goto("/#eksplorasi-3d");
  await expect(page.getByTestId("dataset-fallback")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Median digit" })).toBeVisible();
  await page.getByRole("link", { name: "Analisis", exact: true }).click();
  await page.getByRole("button", { name: "Hadiah", exact: true }).click();
  await page.getByRole("button", { name: "Analisis pesan" }).click();
  await expect(page.getByRole("heading", { name: "Terindikasi Penipuan" })).toBeVisible();
});
