import { validateEmailConfig, sendContactEmail, testEmailConfig } from "../lib/email";

// ---------------------------------------------------------------------------
// Mock nodemailer
// ---------------------------------------------------------------------------
const mockVerify = jest.fn();
const mockSendMail = jest.fn();
const mockCreateTransport = jest.fn(() => ({
  verify: mockVerify,
  sendMail: mockSendMail,
}));

jest.mock("nodemailer", () => ({
  createTransport: (...args: any[]) => mockCreateTransport(...args),
}));

// ---------------------------------------------------------------------------
// Helpers to manage env vars cleanly per test
// ---------------------------------------------------------------------------
const SMTP_VARS = {
  SMTP_HOST: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_USER: "user@example.com",
  SMTP_PASS: "secret",
};

function setSmtpEnv(overrides: Partial<typeof SMTP_VARS> = {}) {
  Object.assign(process.env, { ...SMTP_VARS, ...overrides });
}

function clearSmtpEnv() {
  ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"].forEach(
    (k) => delete process.env[k],
  );
}

// ---------------------------------------------------------------------------
// validateEmailConfig()
// ---------------------------------------------------------------------------
describe("validateEmailConfig()", () => {
  afterEach(() => clearSmtpEnv());

  it("returns valid=true when all SMTP vars are present", () => {
    setSmtpEnv();
    const result = validateEmailConfig();
    expect(result.valid).toBe(true);
    expect(result.missing).toHaveLength(0);
  });

  it("returns valid=false and lists missing vars", () => {
    clearSmtpEnv();
    const result = validateEmailConfig();
    expect(result.valid).toBe(false);
    expect(result.missing).toContain("SMTP_HOST");
    expect(result.missing).toContain("SMTP_PORT");
    expect(result.missing).toContain("SMTP_USER");
    expect(result.missing).toContain("SMTP_PASS");
  });

  it("identifies a single missing variable correctly", () => {
    setSmtpEnv();
    delete process.env.SMTP_PASS;
    const result = validateEmailConfig();
    expect(result.valid).toBe(false);
    expect(result.missing).toEqual(["SMTP_PASS"]);
  });
});

// ---------------------------------------------------------------------------
// sendContactEmail()
// ---------------------------------------------------------------------------
describe("sendContactEmail()", () => {
  const validData = {
    name: "João Silva",
    email: "joao@example.com",
    message: "Olá, tenho uma dúvida.",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setSmtpEnv();
  });

  afterEach(() => clearSmtpEnv());

  // --- Config validation ---
  it("returns failure when SMTP config is missing", async () => {
    clearSmtpEnv();
    const result = await sendContactEmail(validData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/configura/i);
  });

  // --- Input validation ---
  it("returns failure when name is empty", async () => {
    const result = await sendContactEmail({ ...validData, name: "" });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/incompleto/i);
  });

  it("returns failure when email is empty", async () => {
    const result = await sendContactEmail({ ...validData, email: "" });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/incompleto/i);
  });

  it("returns failure when message is empty", async () => {
    const result = await sendContactEmail({ ...validData, message: "" });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/incompleto/i);
  });

  it("returns failure for invalid email format", async () => {
    const result = await sendContactEmail({ ...validData, email: "not-an-email" });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/formato/i);
  });

  it("rejects email without TLD", async () => {
    const result = await sendContactEmail({ ...validData, email: "user@domain" });
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/formato/i);
  });

  // --- Happy path ---
  it("returns success when SMTP verify and sendMail succeed", async () => {
    mockVerify.mockResolvedValueOnce(true);
    mockSendMail.mockResolvedValueOnce({ messageId: "msg-123" });

    const result = await sendContactEmail(validData);
    expect(result.success).toBe(true);
    expect(result.messageId).toBe("msg-123");
  });

  it("calls transporter.verify() before sending", async () => {
    mockVerify.mockResolvedValueOnce(true);
    mockSendMail.mockResolvedValueOnce({ messageId: "msg-123" });

    await sendContactEmail(validData);
    expect(mockVerify).toHaveBeenCalledTimes(1);
  });

  it("calls sendMail with the correct recipient and subject", async () => {
    mockVerify.mockResolvedValueOnce(true);
    mockSendMail.mockResolvedValueOnce({ messageId: "msg-abc" });

    await sendContactEmail(validData);
    const mailOpts = mockSendMail.mock.calls[0][0];
    expect(mailOpts.to).toBe("contato@solusix.com.br");
    expect(mailOpts.subject).toContain("João Silva");
  });

  it("sets replyTo to the sender's email", async () => {
    mockVerify.mockResolvedValueOnce(true);
    mockSendMail.mockResolvedValueOnce({ messageId: "msg-xyz" });

    await sendContactEmail(validData);
    const mailOpts = mockSendMail.mock.calls[0][0];
    expect(mailOpts.replyTo).toBe("joao@example.com");
  });

  // --- Error handling ---
  it("returns failure with auth error message on authentication failure", async () => {
    mockVerify.mockRejectedValueOnce(new Error("authentication failed"));
    const result = await sendContactEmail(validData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/autentica/i);
  });

  it("returns failure with connection error message on connection failure", async () => {
    mockVerify.mockRejectedValueOnce(new Error("connection refused"));
    const result = await sendContactEmail(validData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/conex/i);
  });

  it("returns failure with timeout error message on timeout", async () => {
    mockVerify.mockRejectedValueOnce(new Error("timeout exceeded"));
    const result = await sendContactEmail(validData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/timeout/i);
  });

  it("does not expose internal error details in production", async () => {
    const originalEnv = process.env.NODE_ENV;
    (process.env as any).NODE_ENV = "production";
    mockVerify.mockRejectedValueOnce(new Error("some internal error"));
    const result = await sendContactEmail(validData);
    expect(result.details).toBeUndefined();
    (process.env as any).NODE_ENV = originalEnv;
  });

  it("exposes error details in development", async () => {
    (process.env as any).NODE_ENV = "development";
    mockVerify.mockRejectedValueOnce(new Error("some internal error"));
    const result = await sendContactEmail(validData);
    expect(result.details).toBeDefined();
    (process.env as any).NODE_ENV = "test";
  });
});

// ---------------------------------------------------------------------------
// testEmailConfig()
// ---------------------------------------------------------------------------
describe("testEmailConfig()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setSmtpEnv();
  });

  afterEach(() => clearSmtpEnv());

  it("returns success result when SMTP works", async () => {
    mockVerify.mockResolvedValueOnce(true);
    mockSendMail.mockResolvedValueOnce({ messageId: "test-msg" });
    const result = await testEmailConfig();
    expect(result.success).toBe(true);
  });

  it("returns failure result when SMTP config is missing", async () => {
    clearSmtpEnv();
    const result = await testEmailConfig();
    expect(result.success).toBe(false);
  });
});
