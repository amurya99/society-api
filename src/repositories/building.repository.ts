
import { createDbClient } from "../db/client";

export type Building = {
  building_id: string;
  society_id: string;
  building_name: string;
};

export async function createBuilding(
  connectionString: string,
  societyId: string,
  buildingName: string
): Promise<Building> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Building>(
      `INSERT INTO buildings (society_id, building_name)
       VALUES ($1, $2)
       RETURNING building_id, society_id, building_name`,
      [societyId, buildingName]
    );

    return result.rows[0];
  } finally {
    await client.end();
  }
}
