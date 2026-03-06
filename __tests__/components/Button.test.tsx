/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "../../components/ui/Button";

describe("Button component", () => {
  // ---- Rendering -----------------------------------------------------------
  it("renders children text", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole("button", { name: /click me/i })).toBeTruthy();
  });

  it("renders as a button element", () => {
    render(<Button>Test</Button>);
    expect(screen.getByRole("button")).toBeTruthy();
  });

  // ---- Variants ------------------------------------------------------------
  it("applies primary variant classes by default", () => {
    const { container } = render(<Button>Primary</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("bg-lime");
  });

  it("applies secondary variant classes", () => {
    const { container } = render(<Button variant="secondary">Secondary</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("bg-navy");
  });

  it("applies outline variant classes", () => {
    const { container } = render(<Button variant="outline">Outline</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("bg-transparent");
    expect(btn.className).toContain("border-lime");
  });

  it("applies ghost variant classes", () => {
    const { container } = render(<Button variant="ghost">Ghost</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("bg-transparent");
    expect(btn.className).toContain("text-lime");
  });

  // ---- Sizes ---------------------------------------------------------------
  it("applies sm size classes", () => {
    const { container } = render(<Button size="sm">Small</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("text-sm");
  });

  it("applies md size classes by default", () => {
    const { container } = render(<Button>Medium</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("text-base");
  });

  it("applies lg size classes", () => {
    const { container } = render(<Button size="lg">Large</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("text-lg");
  });

  // ---- Custom className ----------------------------------------------------
  it("merges custom className with base classes", () => {
    const { container } = render(<Button className="custom-class">Test</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("custom-class");
  });

  // ---- Disabled state ------------------------------------------------------
  it("is disabled when disabled prop is passed", () => {
    render(<Button disabled>Disabled</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
  });

  it("applies disabled opacity classes when disabled", () => {
    const { container } = render(<Button disabled>Disabled</Button>);
    const btn = container.querySelector("button")!;
    expect(btn.className).toContain("disabled:opacity-50");
  });

  // ---- Click handler -------------------------------------------------------
  it("calls onClick handler when clicked", () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick} disabled>Click</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(handleClick).not.toHaveBeenCalled();
  });

  // ---- Type attribute -------------------------------------------------------
  it("passes through type attribute", () => {
    render(<Button type="submit">Submit</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toHaveProperty("type", "submit");
  });

  // ---- displayName ---------------------------------------------------------
  it("has displayName set", () => {
    expect(Button.displayName).toBe("Button");
  });
});
