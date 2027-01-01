import { createFlat as insertFlat } from "../repositories/flat.repository";

export async function registerFlat(
  connectionString: string,
  societyId: string,
  buildingId: string,
  flatNumber: string
) {
  const normalizedFlatNumber = flatNumber.trim();

  if (!normalizedFlatNumber) {
    throw new Error("Flat number is required");
  }

  if (!/^\d+$/.test(buildingId)) {
    throw new Error("Invalid building ID");
  }

  return await insertFlat(
    connectionString,
    societyId,
    buildingId,
    normalizedFlatNumber
  );
}