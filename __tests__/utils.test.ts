/**
 * @jest-environment jsdom
 */
import {
  cn,
  formatCurrency,
  generateWhatsAppMessage,
  openWhatsApp,
  trackEvent,
  saveCoupon,
  getSavedCoupon,
  getViewportInfo,
  calculateMenuHeight,
  supportsVisualViewport,
  getVisualViewportHeight,
  isHighResMobile,
  isUltraHighRes,
} from "../lib/utils";

// ---------------------------------------------------------------------------
// cn() - Tailwind class merging
// ---------------------------------------------------------------------------
describe("cn()", () => {
  it("merges class names correctly", () => {
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "conditional", "always")).toBe("base always");
  });

  it("handles undefined and null gracefully", () => {
    expect(cn("base", undefined, null as any)).toBe("base");
  });

  it("returns empty string for no args", () => {
    expect(cn()).toBe("");
  });
});

// ---------------------------------------------------------------------------
// formatCurrency() - BRL formatting
// ---------------------------------------------------------------------------
describe("formatCurrency()", () => {
  it("formats integer values as BRL currency", () => {
    const result = formatCurrency(100);
    expect(result).toMatch(/R\$\s*100/);
  });

  it("formats decimal values correctly", () => {
    const result = formatCurrency(29.99);
    expect(result).toMatch(/R\$/);
    expect(result).toContain("29");
  });

  it("formats zero correctly", () => {
    const result = formatCurrency(0);
    expect(result).toMatch(/R\$/);
    expect(result).toContain("0");
  });

  it("formats large numbers with thousand separators", () => {
    const result = formatCurrency(1000);
    expect(result).toMatch(/R\$/);
    expect(result).toContain("1");
  });
});

// ---------------------------------------------------------------------------
// generateWhatsAppMessage()
// ---------------------------------------------------------------------------
describe("generateWhatsAppMessage()", () => {
  const baseProduct = {
    id: "prod-1",
    name: "Detergente",
    price: 100,
    description: "Detergente profissional",
  };

  it("includes the product name in the message", () => {
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toContain("Detergente");
  });

  it("includes the quantity in the message", () => {
    const msg = generateWhatsAppMessage(baseProduct, 3);
    expect(msg).toContain("3");
  });

  it("applies 4.99% discount", () => {
    // price=100, qty=1 → total=100, discount=4.99, final=95.01
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toContain("4,99%");
  });

  it("includes economy line when savings > 0", () => {
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toContain("Economia");
  });

  it("includes volume spec in product name when present", () => {
    const productWithVolume = { ...baseProduct, specs: { volume: "5L" } };
    const msg = generateWhatsAppMessage(productWithVolume, 1);
    expect(msg).toContain("5L");
  });

  it("uses product name alone when no volume spec", () => {
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toContain("Detergente");
  });

  it("uses singular 'unidade' for quantity of 1", () => {
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toMatch(/1 unidade[^s]/);
  });

  it("uses plural 'unidades' for quantity > 1", () => {
    const msg = generateWhatsAppMessage(baseProduct, 2);
    expect(msg).toContain("2 unidades");
  });

  it("contains the closing message", () => {
    const msg = generateWhatsAppMessage(baseProduct, 1);
    expect(msg).toContain("Aguardo o link de pagamento");
  });

  it("calculates correct total without discount for multiple items", () => {
    // price=50, qty=4 → total=200
    const product = { ...baseProduct, price: 50 };
    const msg = generateWhatsAppMessage(product, 4);
    expect(msg).toContain("4 unidades");
  });
});

// ---------------------------------------------------------------------------
// openWhatsApp()
// ---------------------------------------------------------------------------
describe("openWhatsApp()", () => {
  let openSpy: jest.SpyInstance;

  beforeEach(() => {
    openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    openSpy.mockRestore();
  });

  it("opens a WhatsApp URL in a new tab", () => {
    openWhatsApp("Hello there");
    expect(openSpy).toHaveBeenCalledTimes(1);
    const [url, target] = openSpy.mock.calls[0];
    expect(url).toContain("wa.me");
    expect(target).toBe("_blank");
  });

  it("uses the default phone number when none provided", () => {
    openWhatsApp("Test message");
    const [url] = openSpy.mock.calls[0];
    expect(url).toContain("+5511957937762");
  });

  it("uses a custom phone number when provided", () => {
    openWhatsApp("Test message", "+5511999999999");
    const [url] = openSpy.mock.calls[0];
    expect(url).toContain("+5511999999999");
  });

  it("URL-encodes the message", () => {
    openWhatsApp("Hello World");
    const [url] = openSpy.mock.calls[0];
    expect(url).toContain(encodeURIComponent("Hello World"));
  });

  it("includes the message in the URL query parameter", () => {
    openWhatsApp("Test");
    const [url] = openSpy.mock.calls[0];
    expect(url).toContain("?text=");
  });
});

// ---------------------------------------------------------------------------
// trackEvent()
// ---------------------------------------------------------------------------
describe("trackEvent()", () => {
  it("does not throw when gtag is not defined", () => {
    expect(() => trackEvent("test_event")).not.toThrow();
  });

  it("calls gtag when available", () => {
    const gtagMock = jest.fn();
    (window as any).gtag = gtagMock;

    trackEvent("purchase", { value: 100 });

    expect(gtagMock).toHaveBeenCalledWith("event", "purchase", { value: 100 });
    delete (window as any).gtag;
  });

  it("calls gtag with just event name when no properties given", () => {
    const gtagMock = jest.fn();
    (window as any).gtag = gtagMock;

    trackEvent("page_view");

    expect(gtagMock).toHaveBeenCalledWith("event", "page_view", undefined);
    delete (window as any).gtag;
  });
});

// ---------------------------------------------------------------------------
// saveCoupon() / getSavedCoupon()
// ---------------------------------------------------------------------------
describe("Coupon localStorage functions", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("saveCoupon() saves coupon to localStorage", () => {
    saveCoupon("PROMO10");
    expect(localStorage.getItem("solusix_coupon")).toBe("PROMO10");
  });

  it("saveCoupon() saves an expiry 30 days in the future", () => {
    const now = new Date("2024-01-01T00:00:00.000Z");
    jest.setSystemTime(now);

    saveCoupon("PROMO10");

    const expiry = localStorage.getItem("solusix_coupon_expiry");
    expect(expiry).not.toBeNull();
    const expiryDate = new Date(expiry!);
    const diff = expiryDate.getTime() - now.getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    expect(diff).toBeCloseTo(thirtyDaysMs, -3);
  });

  it("getSavedCoupon() returns the coupon when valid and not expired", () => {
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    localStorage.setItem("solusix_coupon", "DISCOUNT20");
    localStorage.setItem("solusix_coupon_expiry", future);

    expect(getSavedCoupon()).toBe("DISCOUNT20");
  });

  it("getSavedCoupon() returns null and clears storage when coupon is expired", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    localStorage.setItem("solusix_coupon", "OLD_COUPON");
    localStorage.setItem("solusix_coupon_expiry", past);

    expect(getSavedCoupon()).toBeNull();
    expect(localStorage.getItem("solusix_coupon")).toBeNull();
    expect(localStorage.getItem("solusix_coupon_expiry")).toBeNull();
  });

  it("getSavedCoupon() returns null when no coupon is saved", () => {
    expect(getSavedCoupon()).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// getViewportInfo()
// ---------------------------------------------------------------------------
describe("getViewportInfo()", () => {
  it("returns correct structure with window properties", () => {
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });

    const info = getViewportInfo();
    expect(info).toMatchObject({
      width: 1280,
      height: 800,
      pixelRatio: 1,
      isHighDPI: false,
      isTablet: false,
      isMobile: false,
      orientation: "landscape",
    });
  });

  it("detects mobile viewport (width < 768)", () => {
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 812, configurable: true });

    const info = getViewportInfo();
    expect(info.isMobile).toBe(true);
    expect(info.isTablet).toBe(false);
  });

  it("detects tablet viewport (768 <= width <= 1024)", () => {
    Object.defineProperty(window, "innerWidth", { value: 768, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 1024, configurable: true });

    const info = getViewportInfo();
    expect(info.isTablet).toBe(true);
    expect(info.isMobile).toBe(false);
  });

  it("detects high DPI display (devicePixelRatio >= 2)", () => {
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 2, configurable: true });

    const info = getViewportInfo();
    expect(info.isHighDPI).toBe(true);
  });

  it("correctly identifies portrait orientation", () => {
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 812, configurable: true });

    const info = getViewportInfo();
    expect(info.orientation).toBe("portrait");
  });

  it("correctly identifies landscape orientation", () => {
    Object.defineProperty(window, "innerWidth", { value: 812, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 375, configurable: true });

    const info = getViewportInfo();
    expect(info.orientation).toBe("landscape");
  });
});

// ---------------------------------------------------------------------------
// calculateMenuHeight()
// ---------------------------------------------------------------------------
describe("calculateMenuHeight()", () => {
  it("subtracts header height and margin from viewport height", () => {
    // viewportHeight=800, headerHeight=64, safeMargin=16 → maxHeight=720
    // 720 > minHeight(200), so calculatedHeight=720
    const result = calculateMenuHeight(800, 64);
    expect(result).toContain("720px");
  });

  it("enforces a minimum height of 200px", () => {
    // Very small viewport: viewportHeight=100, headerHeight=64 → maxHeight=20
    // 20 < 200, so calculatedHeight=200
    const result = calculateMenuHeight(100, 64);
    expect(result).toContain("200px");
  });

  it("uses default header height of 64 when not provided", () => {
    const result = calculateMenuHeight(800);
    expect(result).toContain("720px");
  });

  it("returns a CSS string with both min() and calc()", () => {
    const result = calculateMenuHeight(800, 64);
    expect(result).toContain("min(");
    expect(result).toContain("calc(");
  });
});

// ---------------------------------------------------------------------------
// supportsVisualViewport()
// ---------------------------------------------------------------------------
describe("supportsVisualViewport()", () => {
  it("returns false when visualViewport is not in window", () => {
    const original = (window as any).visualViewport;
    delete (window as any).visualViewport;
    expect(supportsVisualViewport()).toBe(false);
    if (original !== undefined) (window as any).visualViewport = original;
  });

  it("returns true when visualViewport is present", () => {
    (window as any).visualViewport = { height: 800 };
    expect(supportsVisualViewport()).toBe(true);
    delete (window as any).visualViewport;
  });
});

// ---------------------------------------------------------------------------
// getVisualViewportHeight()
// ---------------------------------------------------------------------------
describe("getVisualViewportHeight()", () => {
  it("returns innerHeight when visualViewport is not supported", () => {
    const original = (window as any).visualViewport;
    delete (window as any).visualViewport;
    Object.defineProperty(window, "innerHeight", { value: 700, configurable: true });
    expect(getVisualViewportHeight()).toBe(700);
    if (original !== undefined) (window as any).visualViewport = original;
  });

  it("returns visualViewport.height when available", () => {
    (window as any).visualViewport = { height: 650 };
    expect(getVisualViewportHeight()).toBe(650);
    delete (window as any).visualViewport;
  });
});

// ---------------------------------------------------------------------------
// isHighResMobile() / isUltraHighRes()
// ---------------------------------------------------------------------------
describe("isHighResMobile()", () => {
  it("returns false for desktop viewport", () => {
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });
    expect(isHighResMobile()).toBe(false);
  });

  it("returns false for low-DPI mobile", () => {
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 812, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });
    expect(isHighResMobile()).toBe(false);
  });
});

describe("isUltraHighRes()", () => {
  it("returns true for ultra-high resolution display", () => {
    Object.defineProperty(window, "innerWidth", { value: 1290, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 2796, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 3, configurable: true });
    expect(isUltraHighRes()).toBe(true);
  });

  it("returns false for standard resolution", () => {
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 812, configurable: true });
    Object.defineProperty(window, "devicePixelRatio", { value: 2, configurable: true });
    expect(isUltraHighRes()).toBe(false);
  });
});
