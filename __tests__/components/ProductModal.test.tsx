/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProductModal } from "../../components/ProductModal";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }: any) => <img src={src} alt={alt} />,
}));

// Mock openWhatsApp and trackEvent to avoid window.open calls
jest.mock("@/lib/utils", () => ({
  ...jest.requireActual("@/lib/utils"),
  openWhatsApp: jest.fn(),
  trackEvent: jest.fn(),
}));

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------
const baseProduct = {
  id: "prod-1",
  name: "Detergente Profissional",
  price: 100,
  image: "/detergente.jpg",
  description: "Detergente de alta performance.",
};

const productWithFeatures = {
  ...baseProduct,
  features: ["Biodegradável", "Alta concentração", "Aroma neutro"],
};

const productWithSpecs = {
  ...baseProduct,
  specs: { volume: "5L", ph: "7.0" },
  pricePerLiter: 20,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("ProductModal component", () => {
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ---- Visibility ----------------------------------------------------------
  it("renders content when isOpen=true", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    // Product name appears in header h2 and in the price-per-liter row; use heading role
    expect(screen.getByRole("heading", { name: "Detergente Profissional" })).toBeTruthy();
  });

  it("renders nothing when isOpen=false", () => {
    const { container } = render(
      <ProductModal product={baseProduct} isOpen={false} onClose={onClose} />,
    );
    expect(screen.queryByText("Detergente Profissional")).toBeNull();
  });

  // ---- Product info --------------------------------------------------------
  it("shows product name in header", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getAllByText("Detergente Profissional").length).toBeGreaterThan(0);
  });

  it("shows product description", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByText("Detergente de alta performance.")).toBeTruthy();
  });

  it("shows product price in BRL", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getAllByText(/R\$/).length).toBeGreaterThan(0);
  });

  // ---- Features list -------------------------------------------------------
  it("renders features when provided", () => {
    render(<ProductModal product={productWithFeatures} isOpen={true} onClose={onClose} />);
    expect(screen.getByText("Biodegradável")).toBeTruthy();
    expect(screen.getByText("Alta concentração")).toBeTruthy();
    expect(screen.getByText("Aroma neutro")).toBeTruthy();
  });

  it("shows 'Características' heading when features are present", () => {
    render(<ProductModal product={productWithFeatures} isOpen={true} onClose={onClose} />);
    expect(screen.getByText("Características")).toBeTruthy();
  });

  // ---- Specs ---------------------------------------------------------------
  it("renders specs when provided", () => {
    render(<ProductModal product={productWithSpecs} isOpen={true} onClose={onClose} />);
    expect(screen.getByText("5L")).toBeTruthy();
  });

  it("shows price per liter when provided", () => {
    render(<ProductModal product={productWithSpecs} isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/\/L/)).toBeTruthy();
  });

  it("shows N/A when pricePerLiter is not provided", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/N\/A/)).toBeTruthy();
  });

  // ---- Quantity selector ---------------------------------------------------
  it("starts with quantity of 1", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByText("1")).toBeTruthy();
  });

  it("increments quantity when + button is clicked", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    const incrementBtn = screen.getByRole("button", { name: "+" });
    fireEvent.click(incrementBtn);
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("decrements quantity when - button is clicked", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    const incrementBtn = screen.getByRole("button", { name: "+" });
    const decrementBtn = screen.getByRole("button", { name: "-" });
    fireEvent.click(incrementBtn);
    fireEvent.click(incrementBtn);
    fireEvent.click(decrementBtn);
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("does not go below quantity of 1", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    const decrementBtn = screen.getByRole("button", { name: "-" });
    fireEvent.click(decrementBtn);
    expect(screen.getByText("1")).toBeTruthy();
  });

  // ---- Discount display ----------------------------------------------------
  it("shows WhatsApp discount price (4.99% off)", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/4.99% OFF/i)).toBeTruthy();
  });

  // ---- Close button --------------------------------------------------------
  it("calls onClose when X button is clicked", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    // The X button is the close button in the header
    const closeButtons = screen.getAllByRole("button");
    // Find the close button (has X icon class)
    const closeBtn = closeButtons.find(btn => btn.querySelector("svg"));
    if (closeBtn) fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });

  // ---- Purchase buttons ----------------------------------------------------
  it("renders 'Pedir via WhatsApp' button", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByRole("button", { name: /pedir via whatsapp/i })).toBeTruthy();
  });

  it("renders 'Comprar no Mercado Livre' button", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByRole("button", { name: /mercado livre/i })).toBeTruthy();
  });

  it("renders 'Comprar na Shopee' button", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    expect(screen.getByRole("button", { name: /shopee/i })).toBeTruthy();
  });

  // ---- WhatsApp order ------------------------------------------------------
  it("calls onClose after WhatsApp order", () => {
    render(<ProductModal product={baseProduct} isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /pedir via whatsapp/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
