import { Hono } from "hono";
import type { AuthVariables } from "../middleware/auth.middleware";
import { registerFlat } from "../services/flat.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

const flatRoutes = new Hono<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>();

flatRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<{
      buildingId?: string;
      flatNumber?: string;
    }>();

    if (
      typeof body.buildingId !== "string" ||
      !/^\d+$/.test(body.buildingId.trim())
    ) {
      return c.json({ message: "Valid building ID is required" }, 400);
    }

    if (
      typeof body.flatNumber !== "string" ||
      !body.flatNumber.trim()
    ) {
      return c.json({ message: "Flat number is required" }, 400);
    }

    const societyId = c.get("auth").societyId;

    const flat = await registerFlat(
      c.env.HYPERDRIVE.connectionString,
      societyId,
      body.buildingId.trim(),
      body.flatNumber
    );

    return c.json(
      {
        message: "Flat created successfully",
        data: flat,
      },
      201
    );
  } catch (error) {
    console.error("Flat creation failed:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return c.json(
        { message: "This flat number already exists in the building" },
        409
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23503"
    ) {
      return c.json(
        { message: "Building does not exist in this society" },
        404
      );
    }

    return c.json({ message: "Unable to create flat" }, 500);
  }
});

export default flatRoutes;