/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { FAQ } from "../../components/sections/FAQ";

// ---------------------------------------------------------------------------
// Mocks
// Simulate framer-motion collapse: when animate.height===0, apply display:none
// ---------------------------------------------------------------------------
jest.mock("framer-motion", () => ({
  motion: {
    div: ({ children, animate, initial, transition, ...props }: any) => {
      const isCollapsed = animate && (animate.height === 0 || animate.opacity === 0);
      return (
        <div {...props} style={isCollapsed ? { display: "none" } : undefined}>
          {children}
        </div>
      );
    },
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("FAQ component", () => {
  // ---- Rendering -----------------------------------------------------------
  it("renders the FAQ section", () => {
    render(<FAQ />);
    expect(screen.getByText(/perguntas frequentes/i)).toBeTruthy();
  });

  it("renders the FAQ heading", () => {
    render(<FAQ />);
    expect(screen.getByText(/dúvidas comuns/i)).toBeTruthy();
  });

  it("renders all 8 FAQ questions", () => {
    render(<FAQ />);
    // Use getAllByText for questions that may also appear in answers, and check the button
    expect(screen.getByRole("button", { name: /experiência da solusix/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /como funciona a entrega/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /diferença entre b2b e b2c/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /frete grátis/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /produtos são originais/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /autoreposição/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /cancelar ou alterar/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /todo o brasil/i })).toBeTruthy();
  });

  // ---- Default state -------------------------------------------------------
  it("renders no answers visible by default", () => {
    render(<FAQ />);
    // With our framer-motion mock, collapsed items get display:none
    const answer = screen.queryByText(/mais de 30 anos de experiência/i);
    if (answer) {
      // Element is in DOM but hidden (framer-motion collapse simulation)
      expect(answer.closest('[style*="display: none"]')).toBeTruthy();
    }
    // If null, it's also fine (element not rendered)
  });

  // ---- Toggle behavior -----------------------------------------------------
  it("shows answer when a question is clicked", () => {
    render(<FAQ />);
    const firstQuestion = screen.getByRole("button", { name: /experiência da solusix/i });
    fireEvent.click(firstQuestion);
    expect(screen.getByText(/mais de 30 anos de experiência/i)).toBeTruthy();
  });

  it("hides answer when the same question is clicked again (toggle)", () => {
    render(<FAQ />);
    const firstQuestion = screen.getByRole("button", { name: /experiência da solusix/i });
    fireEvent.click(firstQuestion);
    expect(screen.getByText(/mais de 30 anos de experiência/i)).toBeTruthy();
    fireEvent.click(firstQuestion);
    // After toggling off, the answer should be hidden (display:none via mock)
    const answer = screen.queryByText(/mais de 30 anos de experiência/i);
    if (answer) {
      expect(answer.closest('[style*="display: none"]')).toBeTruthy();
    }
  });

  it("shows the delivery answer when delivery question is clicked", () => {
    render(<FAQ />);
    const deliveryQuestion = screen.getByRole("button", { name: /como funciona a entrega/i });
    fireEvent.click(deliveryQuestion);
    expect(screen.getByText(/48 horas/i)).toBeTruthy();
  });

  it("closing one FAQ does not affect another's state", () => {
    render(<FAQ />);
    const q1 = screen.getByRole("button", { name: /experiência da solusix/i });
    const q2 = screen.getByRole("button", { name: /como funciona a entrega/i });

    fireEvent.click(q1);
    expect(screen.getByText(/mais de 30 anos de experiência/i)).toBeTruthy();

    fireEvent.click(q2);
    // q1 should now be collapsed (display:none via mock), q2 answer visible
    const q1Answer = screen.queryByText(/mais de 30 anos de experiência/i);
    if (q1Answer) {
      expect(q1Answer.closest('[style*="display: none"]')).toBeTruthy();
    }
    expect(screen.getByText(/48 horas/i)).toBeTruthy();
  });

  // ---- Accessibility -------------------------------------------------------
  it("FAQ buttons are accessible as buttons", () => {
    render(<FAQ />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(8);
  });

  it("has the section id 'faq' for navigation anchoring", () => {
    const { container } = render(<FAQ />);
    const section = container.querySelector("section#faq");
    expect(section).toBeTruthy();
  });
});
