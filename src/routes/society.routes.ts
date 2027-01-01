import { Hono } from "hono";
import { registerSociety } from "../services/society.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

const societyRoutes = new Hono<{ Bindings: Bindings }>();

societyRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<{
      societyName?: string;
      address?: string;
    }>();

    if (typeof body.societyName !== "string") {
      return c.json(
        { message: "Society name is required" },
        400
      );
    }

    const society = await registerSociety(
      c.env.HYPERDRIVE.connectionString,
      body.societyName,
      body.address
    );

    return c.json(
      {
        message: "Society created successfully",
        data: society,
      },
      201
    );
  } catch (error) {
    console.error("Society creation failed:", error);

    return c.json(
      { message: "Unable to create society" },
      500
    );
  }
});

export default societyRoutes;
