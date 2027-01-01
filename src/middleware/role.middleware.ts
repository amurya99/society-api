
import { createMiddleware } from "hono/factory";
import type { AuthVariables } from "./auth.middleware";

type Role = "ADMIN" | "TREASURER" | "RESIDENT";

export function requireRole(...allowedRoles: Role[]) {
  return createMiddleware<{
    Variables: AuthVariables;
  }>(async (c, next) => {
    const auth = c.get("auth");

    if (!allowedRoles.includes(auth.role)) {
      return c.json(
        { message: "You do not have permission to perform this action" },
        403
      );
    }
 
    await next();
  });
}
