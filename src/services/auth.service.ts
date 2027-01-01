
import { findUserForLogin } from "../repositories/auth.repository";
import { verifyPassword } from "../utils/password";
import { createAuthToken } from "../utils/jwt";

type LoginInput = {
  mobileNumber: string;
  password: string;
  societyId: string;
};

type LoginResult = {
  token: string;
  user: {
    userId: string;
    fullName: string;
    societyId: string;
    role: "ADMIN" | "TREASURER" | "RESIDENT";
  };
};

export async function login(
  connectionString: string,
  jwtSecret: string,
  input: LoginInput
): Promise<LoginResult | null> {
  const user = await findUserForLogin(
    connectionString,
    input.mobileNumber.trim(),
    input.societyId.trim()
  );

  if (!user || !user.is_active || !user.password_hash) {
    return null;
  }

  const passwordValid = await verifyPassword(
    input.password,
    user.password_hash
  );

  if (!passwordValid) {
    return null;
  }

  const token = await createAuthToken(
    {
      userId: user.user_id,
      societyId: user.society_id,
      role: user.role,
    },
    jwtSecret
  );

  return {
    token,
    user: {
      userId: user.user_id,
      fullName: user.full_name,
      societyId: user.society_id,
      role: user.role,
    },
  };
}
