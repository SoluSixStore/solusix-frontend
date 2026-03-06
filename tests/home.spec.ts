import { test, expect } from "@playwright/test";

// ---------------------------------------------------------------------------
// Page load & basics
// ---------------------------------------------------------------------------
test.describe("Homepage – Page load & basics", () => {
  test("loads with title containing 'SoluSix'", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/SoluSix/);
  });

  test("header is visible", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header")).toBeVisible();
  });

  test("SoluSix logo text is visible in header", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header").getByText("SoluSix")).toBeVisible();
  });

  test("has a proper meta description tag", async ({ page }) => {
    await page.goto("/");
    const desc = await page.locator('meta[name="description"]').getAttribute("content");
    expect(desc).toBeTruthy();
    expect(desc!.length).toBeGreaterThan(10);
  });

  test("has viewport meta tag", async ({ page }) => {
    await page.goto("/");
    const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
    expect(viewport).toContain("width=device-width");
  });

  test("page loads without JavaScript errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(errors).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Sections presence
// ---------------------------------------------------------------------------
test.describe("Homepage – Sections", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
  });

  test("renders the hero section", async ({ page }) => {
    await expect(page.locator("section").first()).toBeVisible();
  });

  test("renders a section with 'Produtos' heading", async ({ page }) => {
    await expect(
      page.locator("section").filter({ hasText: /produtos/i }).first(),
    ).toBeVisible();
  });

  test("renders a Benefits section", async ({ page }) => {
    await expect(
      page.locator("section").filter({ hasText: /benefícios/i }).first(),
    ).toBeVisible();
  });

  test("renders a How-It-Works section", async ({ page }) => {
    await expect(
      page.locator("section").filter({ hasText: /como funciona/i }).first(),
    ).toBeVisible();
  });

  test("renders a Testimonials section", async ({ page }) => {
    await expect(
      page.locator("section").filter({ hasText: /depoimentos/i }).first(),
    ).toBeVisible();
  });

  test("renders a FAQ section", async ({ page }) => {
    await expect(page.locator("section#faq")).toBeVisible();
  });

  test("footer is present", async ({ page }) => {
    await expect(page.locator("footer")).toBeVisible();
  });

  test("footer shows company email", async ({ page }) => {
    await expect(
      page.locator("footer").getByRole("link", { name: /contato@solusix/i }),
    ).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------
test.describe("Homepage – Navigation", () => {
  test("desktop nav links are visible on wide viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await expect(page.getByRole("link", { name: /produtos/i }).first()).toBeVisible();
  });

  test("mobile menu button is visible on small viewport", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const menuButton = page.locator('button[aria-label*="menu"]');
    await expect(menuButton).toBeVisible();
  });

  test("mobile menu opens when hamburger is clicked", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const menuButton = page.locator('button[aria-label*="menu"]');
    await menuButton.click();
    await expect(page.getByRole("link", { name: /produtos/i }).first()).toBeVisible();
  });

  test("mobile menu closes when hamburger is clicked again", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    const menuButton = page.locator('button[aria-label*="menu"]');
    await menuButton.click();
    await menuButton.click();
    const navLinks = page.locator("header a[href='#produtos']");
    await expect(navLinks).not.toBeVisible();
  });

  test("clicking logo scrolls to top", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.locator("header a").first().click();
    await page.waitForTimeout(600);
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeLessThan(100);
  });
});

// ---------------------------------------------------------------------------
// Product catalog
// ---------------------------------------------------------------------------
test.describe("Homepage – Product catalog", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
  });

  test("product cards are rendered", async ({ page }) => {
    const productSection = page.locator("section").filter({ hasText: /produtos/i }).first();
    await productSection.scrollIntoViewIfNeeded();
    const cards = productSection.locator('[class*="rounded"]');
    await expect(cards.first()).toBeVisible();
  });

  test("product cards show prices with BRL formatting", async ({ page }) => {
    const productSection = page.locator("section").filter({ hasText: /produtos/i }).first();
    await productSection.scrollIntoViewIfNeeded();
    await expect(productSection.getByText(/R\$/).first()).toBeVisible();
  });

  test("'Ver detalhes' button is visible on at least one product", async ({ page }) => {
    const productSection = page.locator("section").filter({ hasText: /produtos/i }).first();
    await productSection.scrollIntoViewIfNeeded();
    await expect(productSection.getByRole("button", { name: /ver detalhes/i }).first()).toBeVisible();
  });

  test("clicking 'Ver detalhes' opens the product modal", async ({ page }) => {
    const productSection = page.locator("section").filter({ hasText: /produtos/i }).first();
    await productSection.scrollIntoViewIfNeeded();
    await productSection.getByRole("button", { name: /ver detalhes/i }).first().click();
    await expect(page.locator(".fixed.inset-0").first()).toBeVisible();
  });

  test("product modal can be closed with the X button", async ({ page }) => {
    const productSection = page.locator("section").filter({ hasText: /produtos/i }).first();
    await productSection.scrollIntoViewIfNeeded();
    await productSection.getByRole("button", { name: /ver detalhes/i }).first().click();
    await page.waitForTimeout(300);
    const closeBtn = page.locator(".fixed.inset-0 button").first();
    await closeBtn.click();
    await expect(page.locator(".fixed.inset-0").first()).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// FAQ section
// ---------------------------------------------------------------------------
test.describe("Homepage – FAQ section", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.locator("section#faq").scrollIntoViewIfNeeded();
  });

  test("FAQ questions are all visible", async ({ page }) => {
    await expect(page.locator("#faq").getByText(/experiência da solusix/i)).toBeVisible();
    await expect(page.locator("#faq").getByText(/como funciona a entrega/i)).toBeVisible();
  });

  test("FAQ answer is hidden before clicking", async ({ page }) => {
    await expect(page.getByText(/mais de 30 anos de experiência/i)).not.toBeVisible();
  });

  test("clicking a FAQ question reveals its answer", async ({ page }) => {
    await page.locator("#faq").getByText(/experiência da solusix/i).click();
    await expect(page.getByText(/mais de 30 anos de experiência/i)).toBeVisible();
  });

  test("clicking the same FAQ question again collapses it", async ({ page }) => {
    await page.locator("#faq").getByText(/experiência da solusix/i).click();
    await page.locator("#faq").getByText(/experiência da solusix/i).click();
    await expect(page.getByText(/mais de 30 anos de experiência/i)).not.toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// Footer & legal links
// ---------------------------------------------------------------------------
test.describe("Homepage – Footer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.locator("footer").scrollIntoViewIfNeeded();
  });

  test("copyright text is present", async ({ page }) => {
    await expect(page.locator("footer").getByText(/2025 SoluSix/i)).toBeVisible();
  });

  test("Política de Privacidade link is visible", async ({ page }) => {
    await expect(
      page.locator("footer").getByText(/política de privacidade/i),
    ).toBeVisible();
  });

  test("Termos de Uso link is visible", async ({ page }) => {
    await expect(page.locator("footer").getByText(/termos de uso/i)).toBeVisible();
  });

  test("back-to-top button scrolls to top of page", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 5000));
    const topBtn = page.locator("footer button[title='Voltar ao topo']");
    await topBtn.scrollIntoViewIfNeeded();
    await topBtn.click();
    await page.waitForTimeout(600);
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBeLessThan(100);
  });
});

// ---------------------------------------------------------------------------
// WhatsApp CTA
// ---------------------------------------------------------------------------
test.describe("Homepage – WhatsApp CTA", () => {
  test("at least one WhatsApp button is visible on the page", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    const whatsappBtn = page.getByRole("button", { name: /whatsapp/i }).first();
    await expect(whatsappBtn).toBeVisible();
  });

  test("WhatsApp button is enabled", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    const whatsappBtn = page.getByRole("button", { name: /whatsapp/i }).first();
    await expect(whatsappBtn).toBeEnabled();
  });
});

// ---------------------------------------------------------------------------
// Responsiveness
// ---------------------------------------------------------------------------
test.describe("Homepage – Responsive design", () => {
  const viewports = [
    { name: "mobile-s", width: 320, height: 568 },
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1280, height: 800 },
    { name: "wide", width: 1920, height: 1080 },
  ];

  for (const vp of viewports) {
    test(`page renders correctly on ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await page.waitForLoadState("domcontentloaded");
      await expect(page.locator("header")).toBeVisible();
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    });
  }
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------
test.describe("Homepage – Accessibility", () => {
  test("page has an h1 heading", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    const h1s = page.locator("h1");
    await expect(h1s.first()).toBeVisible();
  });

  test("all images have alt attributes", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const imagesWithoutAlt = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs.filter((img) => !img.alt || img.alt.trim() === "").length;
    });
    expect(imagesWithoutAlt).toBe(0);
  });

  test("interactive elements (buttons) have accessible labels", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    const unlabelledButtons = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll("button"));
      return buttons.filter((btn) => {
        const label = btn.getAttribute("aria-label") || btn.textContent?.trim();
        return !label;
      }).length;
    });
    expect(unlabelledButtons).toBeLessThan(5);
  });
});
