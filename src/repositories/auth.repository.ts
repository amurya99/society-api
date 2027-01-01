
import { createDbClient } from "../db/client";

export type AuthUser = {
  user_id: string;
  full_name: string;
  mobile_number: string;
  password_hash: string | null;
  is_active: boolean;
  society_id: string;
  role: "ADMIN" | "TREASURER" | "RESIDENT";
};

export async function findUserForLogin(
  connectionString: string,
  mobileNumber: string,
  societyId: string
): Promise<AuthUser | null> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();

    const result = await client.query<AuthUser>(
      `SELECT
         u.user_id,
         u.full_name,
         u.mobile_number,
         u.password_hash,
         u.is_active,
         sur.society_id,
         sur.role
       FROM users u
       INNER JOIN society_user_roles sur
         ON sur.user_id = u.user_id
       WHERE u.mobile_number = $1
         AND sur.society_id = $2
       LIMIT 1`,
      [mobileNumber, societyId]
    );

    return result.rows[0] ?? null;
  } finally {
    await client.end();
  }
}
