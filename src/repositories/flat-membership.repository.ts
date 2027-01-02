import { createDbClient } from "../db/client";

export type FlatMembership = {
  membership_id: string;
  flat_id: string;
  user_id: string;
  relationship_type: "OWNER" | "TENANT" | "FAMILY";
  is_primary_contact: boolean;
  valid_from: string;
  valid_to: string | null;
};

export async function createFlatMembership(
  connectionString: string,
  societyId: string,
  flatId: string,
  userId: string,
  relationshipType: FlatMembership["relationship_type"],
  isPrimaryContact: boolean,
  validFrom: string
): Promise<FlatMembership> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<FlatMembership>(
        `INSERT INTO flat_memberships (
            flat_id,
            user_id,
            relationship_type,
            is_primary_contact,
            valid_from
        )
        SELECT
            f.flat_id,
            sur.user_id,
            $3,
            $4,
            $5
        FROM flats f
            INNER JOIN society_user_roles sur
            ON sur.society_id = f.society_id
            WHERE f.flat_id = $1
            AND f.society_id = $2
            AND sur.user_id = $6
        RETURNING
            membership_id,
            flat_id,
            user_id,
            relationship_type,
            is_primary_contact,
            valid_from,
            valid_to`,
        [
            flatId,
            societyId,
            relationshipType,
            isPrimaryContact,
            validFrom,
            userId
        ]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}