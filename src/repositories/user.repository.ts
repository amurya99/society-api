import { createDbClient } from "../db/client";

export type SocietyRole = "ADMIN" | "TREASURER" | "RESIDENT";

export type User = {
  user_id: string;
  full_name: string;
  mobile_number: string;
  email: string | null;
  is_active: boolean;
};

export async function createUser(
  connectionString: string,
  societyId: string,
  fullName: string,
  mobileNumber: string,
  email: string | null,
  passwordHash: string,
  role: SocietyRole
): Promise<User> {
  const client = createDbClient(connectionString);

  try {
    await client.connect();
    await client.query("BEGIN");

    const userResult = await client.query<User>(
      `INSERT INTO users (
         full_name,
         mobile_number,
         email,
         password_hash
       )
       VALUES ($1, $2, $3, $4)
       RETURNING
         user_id,
         full_name,
         mobile_number,
         email,
         is_active`,
      [fullName, mobileNumber, email, passwordHash]
    );

    const user = userResult.rows[0];

    await client.query(
      `INSERT INTO society_user_roles (
         society_id,
         user_id,
         role
       )
       VALUES ($1, $2, $3)`,
      [societyId, user.user_id, role]
    );

    await client.query("COMMIT");

    return user;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}