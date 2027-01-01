
import { createMiddleware } from "hono/factory";
import { verifyAuthToken } from "../utils/jwt";

export type AuthContext = {
  userId: string;
  societyId: string;
  role: "ADMIN" | "TREASURER" | "RESIDENT";
};

export type AuthVariables = {
  auth: AuthContext;
};

type Bindings = {
  JWT_SECRET: string;
};

export const authMiddleware = createMiddleware<{
  Bindings: Bindings;
  Variables: AuthVariables;
}>(async (c, next) => {
  const authorization = c.req.header("Authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return c.json({ message: "Authentication required" }, 401);
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return c.json({ message: "Authentication required" }, 401);
  }

  try {
    const auth = await verifyAuthToken(token, c.env.JWT_SECRET);

    c.set("auth", auth);

    await next();
  } catch {
    return c.json({ message: "Invalid or expired token" }, 401);
  }
});
