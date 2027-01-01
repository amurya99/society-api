
import { describe, expect, it } from "vitest";
import { createAuthToken, verifyAuthToken } from "../src/utils/jwt";

const secret = "test-secret-key-for-society-api-2026";

const payload = {
  userId: "1",
  societyId: "10",
  role: "ADMIN" as const,
};

describe("JWT utilities", () => {
  it("should create and verify a valid token", async () => {
    const token = await createAuthToken(payload, secret);

    const result = await verifyAuthToken(token, secret);

    expect(result).toEqual(payload);
  });

  it("should reject a token signed with another secret", async () => {
    const token = await createAuthToken(payload, secret);

    await expect(
      verifyAuthToken(token, "another-secret-key-for-society-api")
    ).rejects.toThrow();
  });

  it("should reject a malformed token", async () => {
    await expect(
      verifyAuthToken("invalid.token.value", secret)
    ).rejects.toThrow();
  });
});
