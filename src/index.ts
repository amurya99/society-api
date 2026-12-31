
import { Hono } from "hono";
import { createDbClient } from "./db/client";

type Bindings = {
  HYPERDRIVE: Hyperdrive;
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
  const client = createDbClient(
    c.env.HYPERDRIVE.connectionString
  );

  try {
    await client.connect();

    const result = await client.query(
      "SELECT NOW() AS database_time, current_database() AS database_name"
    );

    return c.json({
      status: "CONNECTED",
      database: result.rows[0].database_name,
      databaseTime: result.rows[0].database_time,
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    return c.json({
      status: "ERROR",
      message: "Unable to connect to the database",
    }, 500);
  } finally {
    await client.end();
  }
});

export default app;
