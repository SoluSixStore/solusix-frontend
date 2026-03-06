import type { NextApiRequest, NextApiResponse } from "next";

// ---------------------------------------------------------------------------
// Mock Resend at module level
// ---------------------------------------------------------------------------
const mockResendSend = jest.fn();
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockResendSend },
  })),
}));

import handler from "../../pages/api/contact-resend";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function buildReq(method: string, body: Record<string, any> = {}): NextApiRequest {
  return { method, body } as NextApiRequest;
}

function buildRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as NextApiResponse;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe("POST /api/contact-resend", () => {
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
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Method not allowed" }),
    );
  });

  // ---- Validation ----------------------------------------------------------
  it("returns 400 when all fields are missing", async () => {
    const req = buildReq("POST", {});
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Todos os campos são obrigatórios" }),
    );
  });

  it("returns 400 when name is missing", async () => {
    const req = buildReq("POST", { email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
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
    const req = buildReq("POST", { name: "João", email: "invalid-email", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Formato de e-mail inválido" }),
    );
  });

  // ---- Missing API key -----------------------------------------------------
  it("returns 500 when RESEND_API_KEY is not set", async () => {
    delete process.env.RESEND_API_KEY;
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringMatching(/configura/i) }),
    );
  });

  // ---- Success path --------------------------------------------------------
  it("returns 200 when Resend sends successfully", async () => {
    mockResendSend.mockResolvedValueOnce({ data: { id: "email-id-1" }, error: null });
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, messageId: "email-id-1" }),
    );
  });

  // ---- Resend error --------------------------------------------------------
  it("returns 500 when Resend returns an error object", async () => {
    mockResendSend.mockResolvedValueOnce({
      data: null,
      error: { message: "domain not verified" },
    });
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringMatching(/e-mail/i) }),
    );
  });

  it("returns 500 when Resend throws an exception", async () => {
    mockResendSend.mockRejectedValueOnce(new Error("Network failure"));
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
  });

  it("does not expose details in production on error", async () => {
    const originalEnv = process.env.NODE_ENV;
    (process.env as any).NODE_ENV = "production";
    mockResendSend.mockRejectedValueOnce(new Error("internal"));
    const req = buildReq("POST", { name: "João", email: "a@b.com", message: "Hi" });
    const res = buildRes();
    await handler(req, res);
    const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
    expect(jsonCall.details).toBeUndefined();
    (process.env as any).NODE_ENV = originalEnv;
  });
});
