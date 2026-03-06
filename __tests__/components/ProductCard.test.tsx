/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ProductCard } from "../../components/ProductCard";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, ...props }: any) => <img src={src} alt={alt} />,
}));

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------
const baseProduct = {
  id: "prod-1",
  name: "Detergente Profissional",
  price: 89.9,
  image: "/products/detergente.jpg",
  description: "Detergente de alta performance para uso profissional.",
};

const productWithVolume = {
  ...baseProduct,
  specs: { volume: "5L" },
};

const productWithOriginalPrice = {
  ...baseProduct,
  originalPrice: 110.0,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("ProductCard component", () => {
  const onProductClick = jest.fn();
  const onWhatsAppClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ---- Rendering -----------------------------------------------------------
  it("renders the product name", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    expect(screen.getByText("Detergente Profissional")).toBeTruthy();
  });

  it("renders the product description", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    expect(screen.getByText(/alta performance/i)).toBeTruthy();
  });

  it("renders the product price in BRL format", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    // Price should be formatted as BRL
    expect(screen.getByText(/R\$/)).toBeTruthy();
  });

  it("renders product image with correct alt text", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    const img = screen.getByAltText("Detergente Profissional");
    expect(img).toBeTruthy();
  });

  // ---- Volume badge --------------------------------------------------------
  it("renders volume badge when specs.volume is present", () => {
    render(
      <ProductCard
        product={productWithVolume}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    expect(screen.getByText("5L")).toBeTruthy();
  });

  it("does not render volume badge when specs.volume is absent", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    // "5L" should not appear
    expect(screen.queryByText("5L")).toBeNull();
  });

  // ---- Original price ------------------------------------------------------
  it("renders original price when provided", () => {
    render(
      <ProductCard
        product={productWithOriginalPrice}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    // There should be two price elements - current and original
    const prices = screen.getAllByText(/R\$/);
    expect(prices.length).toBeGreaterThanOrEqual(2);
  });

  // ---- WhatsApp discount badge -------------------------------------------
  it("renders the WhatsApp discount badge", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    expect(screen.getByText(/-4.99% WhatsApp/i)).toBeTruthy();
  });

  // ---- Action buttons ------------------------------------------------------
  it("renders 'Ver detalhes' button", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    expect(screen.getByRole("button", { name: /ver detalhes/i })).toBeTruthy();
  });

  it("calls onProductClick when 'Ver detalhes' is clicked", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /ver detalhes/i }));
    expect(onProductClick).toHaveBeenCalledWith(baseProduct);
  });

  it("calls onProductClick when the image area is clicked", () => {
    const { container } = render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    const imageWrapper = container.querySelector(".cursor-pointer")!;
    fireEvent.click(imageWrapper);
    expect(onProductClick).toHaveBeenCalledWith(baseProduct);
  });

  it("calls onWhatsAppClick when WhatsApp button is clicked", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    fireEvent.click(screen.getByTitle("Pedir via WhatsApp"));
    expect(onWhatsAppClick).toHaveBeenCalledWith(baseProduct);
  });

  it("does not call onWhatsAppClick when 'Ver detalhes' is clicked", () => {
    render(
      <ProductCard
        product={baseProduct}
        onProductClick={onProductClick}
        onWhatsAppClick={onWhatsAppClick}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /ver detalhes/i }));
    expect(onWhatsAppClick).not.toHaveBeenCalled();
  });
});
