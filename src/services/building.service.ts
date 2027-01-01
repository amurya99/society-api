
import { createBuilding as insertBuilding } from "../repositories/building.repository";

export async function registerBuilding(
  connectionString: string,
  societyId: string,
  buildingName: string
) {
  const normalizedName = buildingName.trim();

  if (!normalizedName) {
    throw new Error("Building name is required");
  }

  return await insertBuilding(
    connectionString,
    societyId,
    normalizedName
  );
}
