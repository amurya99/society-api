import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/utils/password";

describe("Password utilities", () => {
  it("should generate different hashes for the same password", async () => {
    const password = "Society@2026";

    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    expect(hash1).not.toBe(hash2);
  });

  it("should verify the correct password", async () => {
    const password = "Society@2026";
    const hash = await hashPassword(password);

    expect(await verifyPassword(password, hash)).toBe(true);
  });

  it("should reject an incorrect password", async () => {
    const hash = await hashPassword("Society@2026");

    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });
});