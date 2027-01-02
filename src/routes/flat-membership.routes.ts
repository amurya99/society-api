import { Hono } from "hono";
import type { AuthVariables } from "../middleware/auth.middleware";
import { registerFlatMembership } from "../services/flat-membership.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

const flatMembershipRoutes = new Hono<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>();

flatMembershipRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<{
      flatId?: string;
      userId?: string;
      relationshipType?: string;
      isPrimaryContact?: boolean;
      validFrom?: string;
    }>();

    if (
      typeof body.flatId !== "string" ||
      !/^\d+$/.test(body.flatId.trim())
    ) {
      return c.json({ message: "Valid flat ID is required" }, 400);
    }

    if (
      typeof body.userId !== "string" ||
      !/^\d+$/.test(body.userId.trim())
    ) {
      return c.json({ message: "Valid user ID is required" }, 400);
    }

    if (
      typeof body.relationshipType !== "string" ||
      !["OWNER", "TENANT", "FAMILY"].includes(body.relationshipType)
    ) {
      return c.json({ message: "Valid relationship type is required" }, 400);
    }

    if (typeof body.isPrimaryContact !== "boolean") {
      return c.json({ message: "Primary contact status is required" }, 400);
    }

    if (
      typeof body.validFrom !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.validFrom)
    ) {
      return c.json({ message: "Valid start date is required (YYYY-MM-DD)" }, 400);
    }

    const membership = await registerFlatMembership(
      c.env.HYPERDRIVE.connectionString,
      c.get("auth").societyId,
      {
        flatId: body.flatId.trim(),
        userId: body.userId.trim(),
        relationshipType: body.relationshipType as "OWNER" | "TENANT" | "FAMILY",
        isPrimaryContact: body.isPrimaryContact,
        validFrom: body.validFrom,
      }
    );

    if (!membership) {
      return c.json(
        { message: "Flat or user does not belong to this society" },
        404
      );
    }

    return c.json(
      {
        message: "Flat membership created successfully",
        data: membership,
      },
      201
    );
  } catch (error) {
    console.error("Flat membership creation failed:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return c.json(
        { message: "Duplicate active membership or primary contact already exists" },
        409
      );
    }

    return c.json({ message: "Unable to create flat membership" }, 500);
  }
});

export default flatMembershipRoutes;