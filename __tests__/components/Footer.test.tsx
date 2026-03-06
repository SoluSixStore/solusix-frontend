/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Footer } from "../../components/Footer";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
jest.mock("@/lib/utils", () => ({
  openWhatsApp: jest.fn(),
}));

import { openWhatsApp } from "../../lib/utils";
const mockOpenWhatsApp = openWhatsApp as jest.MockedFunction<typeof openWhatsApp>;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("Footer component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // mock scrollTo
    window.scrollTo = jest.fn();
  });

  // ---- Basic rendering -----------------------------------------------------
  it("renders the company name", () => {
    render(<Footer />);
    expect(screen.getByText("SoluSix")).toBeTruthy();
  });

  it("renders the company tagline", () => {
    render(<Footer />);
    expect(screen.getByText(/clicou, chegou/i)).toBeTruthy();
  });

  it("renders the email contact link", () => {
    render(<Footer />);
    const emailLink = screen.getByRole("link", { name: /contato@solusix/i });
    expect(emailLink).toBeTruthy();
    expect(emailLink.getAttribute("href")).toBe("mailto:contato@solusix.com.br");
  });

  it("renders the location info", () => {
    render(<Footer />);
    expect(screen.getByText(/são paulo/i)).toBeTruthy();
  });

  it("renders the copyright text", () => {
    render(<Footer />);
    expect(screen.getByText(/2025 solusix/i)).toBeTruthy();
  });

  it("renders the service hours", () => {
    render(<Footer />);
    expect(screen.getByText(/segunda a sexta/i)).toBeTruthy();
  });

  // ---- Navigation links ----------------------------------------------------
  it("renders the Produtos quick link", () => {
    render(<Footer />);
    const produtosLink = screen.getByRole("link", { name: /produtos/i });
    expect(produtosLink.getAttribute("href")).toBe("#produtos");
  });

  // ---- WhatsApp buttons ----------------------------------------------------
  it("renders phone numbers as clickable buttons", () => {
    render(<Footer />);
    expect(screen.getByText("(11) 95793-7762")).toBeTruthy();
    expect(screen.getByText("(11) 94828-6208")).toBeTruthy();
  });

  it("calls openWhatsApp when a phone button is clicked", () => {
    render(<Footer />);
    const phoneButton = screen.getByText("(11) 95793-7762").closest("button")!;
    fireEvent.click(phoneButton);
    expect(mockOpenWhatsApp).toHaveBeenCalled();
  });

  it("calls openWhatsApp with the WhatsApp quick link button", () => {
    render(<Footer />);
    const whatsappBtn = screen.getByRole("button", { name: /whatsapp/i });
    fireEvent.click(whatsappBtn);
    expect(mockOpenWhatsApp).toHaveBeenCalled();
  });

  // ---- Back to top ---------------------------------------------------------
  it("renders the back-to-top button", () => {
    render(<Footer />);
    const topBtn = screen.getByTitle("Voltar ao topo");
    expect(topBtn).toBeTruthy();
  });

  it("calls window.scrollTo when back-to-top is clicked", () => {
    render(<Footer />);
    fireEvent.click(screen.getByTitle("Voltar ao topo"));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  // ---- Policy callbacks (with props) --------------------------------------
  it("renders Política de Privacidade as button when callback provided", () => {
    const onOpen = jest.fn();
    render(<Footer onOpenPoliticaPrivacidade={onOpen} />);
    const btn = screen.getByRole("button", { name: /política de privacidade/i });
    fireEvent.click(btn);
    expect(onOpen).toHaveBeenCalled();
  });

  it("renders Termos de Uso as button when callback provided", () => {
    const onOpen = jest.fn();
    render(<Footer onOpenTermosUso={onOpen} />);
    const btn = screen.getByRole("button", { name: /termos de uso/i });
    fireEvent.click(btn);
    expect(onOpen).toHaveBeenCalled();
  });

  it("renders Política de Frete as button when callback provided", () => {
    const onOpen = jest.fn();
    render(<Footer onOpenPoliticaFrete={onOpen} />);
    const btn = screen.getByRole("button", { name: /política de frete/i });
    fireEvent.click(btn);
    expect(onOpen).toHaveBeenCalled();
  });

  it("renders Trocas e Devoluções as button when callback provided", () => {
    const onOpen = jest.fn();
    render(<Footer onOpenTrocasDevolucoes={onOpen} />);
    const btn = screen.getByRole("button", { name: /trocas e devoluções/i });
    fireEvent.click(btn);
    expect(onOpen).toHaveBeenCalled();
  });

  // ---- Policy links (without props) ----------------------------------------
  it("renders Política de Privacidade as a link when no callback provided", () => {
    render(<Footer />);
    const link = screen.getByRole("link", { name: /política de privacidade/i });
    expect(link.getAttribute("href")).toBe("/politica-privacidade");
  });
});
