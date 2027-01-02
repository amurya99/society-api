import { Hono } from "hono";
import { checkDatabase } from "./services/database.service";

import societyRoutes from "./routes/society.routes";
import authRoutes from "./routes/auth.routes";
import buildingRoutes from "./routes/building.routes";
import flatRoutes from "./routes/flat.routes";
import flatMembershipRoutes from "./routes/flat-membership.routes";
import userRoutes from "./routes/user.routes";
import paymentRoutes from "./routes/payment.routes";

import { authMiddleware } from "./middleware/auth.middleware";
import { requireRole } from "./middleware/role.middleware";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
  JWT_SECRET: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.get("/api/health", (c) => {
  return c.json({
    status: "UP",
    application: "society-api",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/db-test", async (c) => {
  try {
    const result = await checkDatabase(
      c.env.HYPERDRIVE.connectionString
    );

    return c.json(result);
  } catch (error) {
    console.error("Database connection failed:", error);

    return c.json(
      {
        status: "ERROR",
        message: "Unable to connect to the database",
      },
      500
    );
  }
});

app.get("/api/me", authMiddleware, (c) => {
  return c.json({
    message: "Authenticated successfully",
    user: c.get("auth"),
  });
});

app.get(
  "/admin-only",
  authMiddleware,
  requireRole("ADMIN"),
  (c) => c.json({ message: "Admin access granted" })
);

app.route("/api/auth", authRoutes);
app.use(
  "/api/societies",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/societies/*",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/buildings",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/buildings/*",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/flats",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/flats/*",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/flat-memberships",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/flat-memberships/*",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/users",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/users/*",
  authMiddleware,
  requireRole("ADMIN")
);

app.use(
  "/api/payments",
  authMiddleware,
  requireRole("ADMIN", "TREASURER")
);
app.use(
  "/api/payments/*",
  authMiddleware,
  requireRole("ADMIN", "TREASURER")
);

app.route("/api/payments", paymentRoutes);
app.route("/api/users", userRoutes);
app.route("/api/flat-memberships", flatMembershipRoutes);
app.route("/api/flats", flatRoutes);
app.route("/api/buildings", buildingRoutes);
app.route("/api/societies", societyRoutes);

export default app;
