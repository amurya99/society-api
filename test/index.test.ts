
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";

describe("Society API", () => {
  it("should return application health status", async () => {
    const response = await exports.default.fetch(
      "https://example.com/api/health"
    );

    expect(response.status).toBe(200);

    const body = await response.json<{
      status: string;
      application: string;
    }>();

    expect(body.status).toBe("UP");
    expect(body.application).toBe("society-api");
  });

  it("should validate society creation requests", async () => {
    const response = await exports.default.fetch(
      "https://example.com/api/societies",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }
    );

    expect(response.status).toBe(400);

    const body = await response.json<{
      message: string;
    }>();

    expect(body.message).toBe("Society name is required");
  });
});
