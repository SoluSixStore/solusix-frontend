/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { Badge } from "../../components/ui/Badge";

describe("Badge component", () => {
  it("renders children text", () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("renders as a span element", () => {
    const { container } = render(<Badge>Label</Badge>);
    expect(container.querySelector("span")).toBeTruthy();
  });

  // ---- Variants ------------------------------------------------------------
  it("applies 'new' variant classes", () => {
    const { container } = render(<Badge variant="new">New</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("bg-lime");
    expect(span.className).toContain("text-navy");
  });

  it("applies 'off' variant classes", () => {
    const { container } = render(<Badge variant="off">-10%</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("bg-red-500");
    expect(span.className).toContain("text-white");
  });

  it("applies 'premium' variant classes", () => {
    const { container } = render(<Badge variant="premium">Premium</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("bg-gradient-to-r");
  });

  it("applies 'default' variant classes when no variant specified", () => {
    const { container } = render(<Badge>Default</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("bg-gray-200");
    expect(span.className).toContain("text-gray-800");
  });

  // ---- Custom className ----------------------------------------------------
  it("merges custom className", () => {
    const { container } = render(<Badge className="my-custom">Badge</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("my-custom");
  });

  // ---- Base classes --------------------------------------------------------
  it("always includes rounded-full for pill shape", () => {
    const { container } = render(<Badge>Pill</Badge>);
    const span = container.querySelector("span")!;
    expect(span.className).toContain("rounded-full");
  });
});
