import { Hono } from "hono";
import type { AuthVariables } from "../middleware/auth.middleware";
import { registerUser } from "../services/user.service";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
};

const userRoutes = new Hono<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>();

userRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json<{
      fullName?: string;
      mobileNumber?: string;
      email?: string;
      password?: string;
      role?: string;
    }>();

    if (
      typeof body.fullName !== "string" ||
      !body.fullName.trim()
    ) {
      return c.json({ message: "Full name is required" }, 400);
    }

    if (
      typeof body.mobileNumber !== "string" ||
      !body.mobileNumber.trim()
    ) {
      return c.json({ message: "Mobile number is required" }, 400);
    }

    if (
      typeof body.password !== "string" ||
      body.password.length < 12
    ) {
      return c.json(
        { message: "Password must be at least 12 characters long" },
        400
      );
    }

    if (
      typeof body.role !== "string" ||
      !["ADMIN", "TREASURER", "RESIDENT"].includes(body.role)
    ) {
      return c.json({ message: "Valid society role is required" }, 400);
    }

    if (
      body.email !== undefined &&
      typeof body.email !== "string"
    ) {
      return c.json({ message: "Invalid email address" }, 400);
    }

    const user = await registerUser(
      c.env.HYPERDRIVE.connectionString,
      c.get("auth").societyId,
      {
        fullName: body.fullName,
        mobileNumber: body.mobileNumber,
        email: body.email,
        password: body.password,
        role: body.role as "ADMIN" | "TREASURER" | "RESIDENT",
      }
    );

    return c.json(
      {
        message: "User created successfully",
        data: user,
      },
      201
    );
  } catch (error) {
    console.error("User creation failed:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return c.json(
        { message: "A user with this mobile number already exists" },
        409
      );
    }

    return c.json({ message: "Unable to create user" }, 500);
  }
});

export default userRoutes;