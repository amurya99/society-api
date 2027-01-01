import { createDbClient } from "../db/client";

export async function checkDatabase(connectionString: string) {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query(`
      SELECT
        NOW() AS database_time,
        current_database() AS database_name
    `);

    return {
      status: "CONNECTED",
      database: result.rows[0].database_name,
      databaseTime: result.rows[0].database_time,
    };
  } catch (error) {
    console.error("Database service error:", error);
    throw error;
  } finally {
    await client.end();
  }
}