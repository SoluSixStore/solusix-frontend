import type { NextApiRequest, NextApiResponse } from "next";

// ---------------------------------------------------------------------------
// Mocks (must be declared before imports that use them)
// ---------------------------------------------------------------------------
const mockResendSend = jest.fn();
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockResendSend },
  })),
}));

const mockSendContactEmail = jest.fn();
jest.mock("@/lib/email", () => ({
  sendContactEmail: (...args: any[]) => mockSendContactEmail(...args),
}));

import handler from "../../pages/api/contact";

// ---------------------------------------------------------------------------
// Helper: build minimal mock req/res
// ---------------------------------------------------------------------------
function buildReq(method: string, body: Record<string, any> = {}): NextApiRequest {
  return { method, body } as NextApiRequest;
}

function buildRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as NextApiResponse;
  return res;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("POST /api/contact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.RESEND_API_KEY = "re_test_key";
  });

  afterEach(() => {
    delete process.env.RESEND_API_KEY;
  });

  // ---- Method guard --------------------------------------------------------
  it("returns 405 for non-POST requests", async () => {
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: "Method not allowed" }));
  });

  it("returns 405 for PUT requests", async () => {
    const req = buildReq("PUT", { name: "A", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(405);
  });

  // ---- Validation ----------------------------------------------------------
  it("returns 400 when name is missing", async () => {
    const req = buildReq("POST", { email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Todos os campos são obrigatórios" }),
    );
  });

  it("returns 400 when email is missing", async () => {
    const req = buildReq("POST", { name: "João", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("returns 400 when message is missing", async () => {
    const req = buildReq("POST", { name: "João", email: "a@b.com" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it("returns 400 for invalid email format", async () => {
    const req = buildReq("POST", { name: "João", email: "not-an-email", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Formato de e-mail inválido" }),
    );
  });

  // ---- Missing API key -----------------------------------------------------
  it("returns 500 when RESEND_API_KEY is not configured", async () => {
    delete process.env.RESEND_API_KEY;
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringMatching(/configura/i) }),
    );
  });

  // ---- Resend success path -------------------------------------------------
  it("returns 200 via Resend when email is sent successfully", async () => {
    mockResendSend.mockResolvedValueOnce({ data: { id: "resend-123" }, error: null });
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, method: "resend" }),
    );
  });

  it("includes messageId in response on Resend success", async () => {
    mockResendSend.mockResolvedValueOnce({ data: { id: "resend-abc" }, error: null });
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ messageId: "resend-abc" }),
    );
  });

  // ---- Resend error → SMTP fallback ----------------------------------------
  it("falls back to SMTP when Resend returns an error object", async () => {
    mockResendSend.mockResolvedValueOnce({ data: null, error: { message: "Resend failed" } });
    mockSendContactEmail.mockResolvedValueOnce({ success: true, messageId: "smtp-456" });

    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, method: "smtp" }),
    );
  });

  it("falls back to SMTP when Resend throws", async () => {
    mockResendSend.mockRejectedValueOnce(new Error("Network error"));
    mockSendContactEmail.mockResolvedValueOnce({ success: true, messageId: "smtp-789" });

    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ method: "smtp" }),
    );
  });

  // ---- Both fail -----------------------------------------------------------
  it("returns 500 when both Resend and SMTP fail", async () => {
    mockResendSend.mockRejectedValueOnce(new Error("Resend down"));
    mockSendContactEmail.mockResolvedValueOnce({ success: false, error: "SMTP failed" });

    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.any(String) }),
    );
  });

  it("returns 500 when Resend and SMTP both throw", async () => {
    mockResendSend.mockRejectedValueOnce(new Error("Resend down"));
    mockSendContactEmail.mockRejectedValueOnce(new Error("SMTP also down"));

    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
