
import { Hono } from "hono";
import { login } from "../services/auth.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
  JWT_SECRET: string;
};

const authRoutes = new Hono<{ Bindings: Bindings }>();

authRoutes.post("/login", async (c) => {
  try {
    const body = await c.req.json<{
      mobileNumber?: string;
      password?: string;
      societyId?: string;
    }>();

    if (
      typeof body.mobileNumber !== "string" ||
      typeof body.password !== "string" ||
      typeof body.societyId !== "string" ||
      !body.mobileNumber.trim() ||
      !body.password ||
      !/^\d+$/.test(body.societyId.trim())
    ) {
      return c.json(
        { message: "Mobile number, password and society ID are required" },
        400
      );
    }

    const result = await login(
      c.env.HYPERDRIVE.connectionString,
      c.env.JWT_SECRET,
      {
        mobileNumber: body.mobileNumber,
        password: body.password,
        societyId: body.societyId,
      }
    );

    if (!result) {
      return c.json(
        { message: "Invalid mobile number, password or society" },
        401
      );
    }

    return c.json({
      message: "Login successful",
      data: result,
    });
  } catch (error) {
    console.error("Login failed:", error);

    return c.json(
      { message: "Unable to process login request" },
      500
    );
  }
});

export default authRoutes;
