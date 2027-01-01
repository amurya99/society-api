import { Hono } from "hono";
import { registerBuilding } from "../services/building.service";
import type { AuthVariables } from "../middleware/auth.middleware";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

const buildingRoutes = new Hono<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>();

buildingRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<{
      buildingName?: string;
    }>();

    if (
      typeof body.buildingName !== "string" ||
      !body.buildingName.trim()
    ) {
      return c.json({ message: "Building name is required" }, 400);
    }

    // Society ID comes from the authenticated user's JWT.
    const societyId = c.get("auth").societyId;

    const building = await registerBuilding(
      c.env.HYPERDRIVE.connectionString,
      societyId,
      body.buildingName
    );

    return c.json(
      {
        message: "Building created successfully",
        data: building,
      },
      201
    );
  } catch (error) {
    console.error("Building creation failed:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return c.json(
        { message: "A building with this name already exists" },
        409
      );
    }

    return c.json({ message: "Unable to create building" }, 500);
  }
});

export default buildingRoutes;