import type { NextApiRequest, NextApiResponse } from "next";
import handler from "../../pages/api/check-env";

function buildReq(method: string): NextApiRequest {
  return { method } as NextApiRequest;
}

function buildRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as NextApiResponse;
}

describe("GET /api/check-env", () => {
  afterEach(() => {
    delete process.env.RESEND_API_KEY;
  });

  it("returns 405 for non-GET requests", async () => {
    const req = buildReq("POST");
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: "Method not allowed" }),
    );
  });

  it("returns 200 for GET requests", async () => {
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("returns hasApiKey=false when RESEND_API_KEY is absent", async () => {
    delete process.env.RESEND_API_KEY;
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    const body = (res.json as jest.Mock).mock.calls[0][0];
    expect(body.hasApiKey).toBe(false);
    expect(body.apiKeyLength).toBe(0);
  });

  it("returns hasApiKey=true when RESEND_API_KEY is set", async () => {
    process.env.RESEND_API_KEY = "re_live_abc123xyz";
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    const body = (res.json as jest.Mock).mock.calls[0][0];
    expect(body.hasApiKey).toBe(true);
    expect(body.apiKeyLength).toBe("re_live_abc123xyz".length);
  });

  it("returns the first 10 chars of the key in apiKeyStart", async () => {
    process.env.RESEND_API_KEY = "re_live_abc123xyz";
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    const body = (res.json as jest.Mock).mock.calls[0][0];
    expect(body.apiKeyStart).toContain("re_live_ab");
  });

  it("returns the last 4 chars of the key in apiKeyEnd", async () => {
    process.env.RESEND_API_KEY = "re_live_abc123xyz";
    const req = buildReq("GET");
    const res = buildRes();
    await handler(req, res);
    const body = (res.json as jest.Mock).mock.calls[0][0];
    expect(body.apiKeyEnd).toBe("3xyz");
  });
});
