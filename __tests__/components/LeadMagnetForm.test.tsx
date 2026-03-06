/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LeadMagnetForm } from "../../components/LeadMagnetForm";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("LeadMagnetForm component", () => {
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ---- Visibility ----------------------------------------------------------
  it("renders form content when isOpen=true", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    // The h2 heading contains "E-book Gratuito"; use heading role to be specific
    expect(screen.getByRole("heading", { name: /e-book gratuito/i })).toBeTruthy();
  });

  it("renders nothing when isOpen=false", () => {
    render(<LeadMagnetForm isOpen={false} onClose={onClose} />);
    expect(screen.queryByText(/e-book gratuito/i)).toBeNull();
  });

  // ---- Static content ------------------------------------------------------
  it("shows the ebook title", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/checklist de economia/i)).toBeTruthy();
  });

  it("shows the savings claim", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/40%/)).toBeTruthy();
  });

  it("renders the email input field", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByPlaceholderText("seu@email.com")).toBeTruthy();
  });

  it("renders the submit button", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByRole("button", { name: /baixar e-book/i })).toBeTruthy();
  });

  it("renders the privacy note", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/spam/i)).toBeTruthy();
  });

  // ---- Email input ---------------------------------------------------------
  it("updates email input value on change", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "test@example.com" } });
    expect(input.value).toBe("test@example.com");
  });

  it("email input has type=email", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com");
    expect(input.getAttribute("type")).toBe("email");
  });

  it("email input is required", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com");
    expect(input).toHaveProperty("required", true);
  });

  // ---- Form submission flow ------------------------------------------------
  it("shows loading state while submitting", async () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com");
    fireEvent.change(input, { target: { value: "user@test.com" } });
    fireEvent.submit(screen.getByRole("button", { name: /baixar e-book/i }).closest("form")!);
    expect(screen.getByText(/enviando/i)).toBeTruthy();
  });

  it("shows success state after submission completes", async () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com");
    fireEvent.change(input, { target: { value: "user@test.com" } });
    fireEvent.submit(screen.getByRole("button", { name: /baixar e-book/i }).closest("form")!);

    // Fast-forward 1 second (simulate API call resolving)
    jest.advanceTimersByTime(1000);

    await waitFor(() => {
      expect(screen.getByText(/e-book enviado/i)).toBeTruthy();
    });
  });

  it("calls onClose after 3 seconds on success", async () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    const input = screen.getByPlaceholderText("seu@email.com");
    fireEvent.change(input, { target: { value: "user@test.com" } });
    fireEvent.submit(screen.getByRole("button", { name: /baixar e-book/i }).closest("form")!);

    // Submit takes 1 second to resolve
    jest.advanceTimersByTime(1000);
    await waitFor(() => screen.getByText(/e-book enviado/i));

    // Then auto-close after 3 more seconds
    jest.advanceTimersByTime(3000);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  // ---- Close button --------------------------------------------------------
  it("calls onClose when X button is clicked", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    // Close button has no label but is a button with svg child
    const buttons = screen.getAllByRole("button");
    const closeBtn = buttons.find(btn => !btn.textContent?.includes("Baixar"));
    if (closeBtn) fireEvent.click(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });

  // ---- Benefit bullets -----------------------------------------------------
  it("shows checklist item: Dicas práticas", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/dicas práticas/i)).toBeTruthy();
  });

  it("shows checklist item: Checklist de produtos", () => {
    render(<LeadMagnetForm isOpen={true} onClose={onClose} />);
    expect(screen.getByText(/checklist de produtos/i)).toBeTruthy();
  });
});
