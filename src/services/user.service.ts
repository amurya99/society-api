import {
  createUser as insertUser,
  type SocietyRole,
} from "../repositories/user.repository";
import { hashPassword } from "../utils/password";

type CreateUserInput = {
  fullName: string;
  mobileNumber: string;
  email?: string;
  password: string;
  role: SocietyRole;
};

export async function registerUser(
  connectionString: string,
  societyId: string,
  input: CreateUserInput
) {
  const fullName = input.fullName.trim();
  const mobileNumber = input.mobileNumber.trim();
  const email = input.email?.trim() || null;

  if (!fullName) {
    throw new Error("Full name is required");
  }

  if (!/^\+?[1-9]\d{7,14}$/.test(mobileNumber)) {
    throw new Error("Invalid mobile number");
  }

  if (input.password.length < 12) {
    throw new Error("Password must be at least 12 characters long");
  }

  if (!["ADMIN", "TREASURER", "RESIDENT"].includes(input.role)) {
    throw new Error("Invalid society role");
  }

  const passwordHash = await hashPassword(input.password);

  return await insertUser(
    connectionString,
    societyId,
    fullName,
    mobileNumber,
    email,
    passwordHash,
    input.role
  );
}