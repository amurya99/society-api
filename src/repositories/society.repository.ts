import { createDbClient } from "../db/client";

export async function createSociety(
  connectionString: string,
  societyName: string,
  address?: string
) {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query(
      `
        INSERT INTO societies (society_name, address)
        VALUES ($1, $2)
        RETURNING society_id, society_name, address, created_at
      `,
      [societyName, address ?? null]
    );

    return result.rows[0];
  } finally {
    await client.end();
  }
}
