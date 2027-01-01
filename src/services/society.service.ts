import { createSociety as insertSociety } from "../repositories/society.repository";

export async function registerSociety(
  connectionString: string,
  societyName: string,
  address?: string
) {
  const normalizedName = societyName.trim();

  if (!normalizedName) {
    throw new Error("Society name is required");
  }

  const normalizedAddress = address?.trim() || undefined;

  return await insertSociety(
    connectionString,
    normalizedName,
    normalizedAddress
  );
}