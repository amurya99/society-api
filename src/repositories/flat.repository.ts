import { createDbClient } from "../db/client";

export type Flat = {
  flat_id: string;
  society_id: string;
  building_id: string;
  flat_number: string;
  is_active: boolean;
};

export async function createFlat(
  connectionString: string,
  societyId: string,
  buildingId: string,
  flatNumber: string
): Promise<Flat> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<Flat>(
      `INSERT INTO flats (
         society_id,
         building_id,
         flat_number,
         is_active
       )
       VALUES ($1, $2, $3, TRUE)
       RETURNING
         flat_id,
         society_id,
         building_id,
         flat_number,
         is_active`,
      [societyId, buildingId, flatNumber]
    );

    return result.rows[0];
  } finally {
    await client.end();
  }
}