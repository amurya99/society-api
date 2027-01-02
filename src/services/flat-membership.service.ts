import {
  createFlatMembership as insertFlatMembership,
  type FlatMembership,
} from "../repositories/flat-membership.repository";

type CreateMembershipInput = {
  flatId: string;
  userId: string;
  relationshipType: FlatMembership["relationship_type"];
  isPrimaryContact: boolean;
  validFrom: string;
};

export async function registerFlatMembership(
  connectionString: string,
  societyId: string,
  input: CreateMembershipInput
) {
  if (!/^\d+$/.test(input.flatId)) {
    throw new Error("Invalid flat ID");
  }

  if (!/^\d+$/.test(input.userId)) {
    throw new Error("Invalid user ID");
  }

  if (
    !["OWNER", "TENANT", "FAMILY"].includes(input.relationshipType)
  ) {
    throw new Error("Invalid relationship type");
  }

  if (typeof input.isPrimaryContact !== "boolean") {
    throw new Error("Primary contact status must be boolean");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.validFrom)) {
    throw new Error("Valid start date is required in YYYY-MM-DD format");
  }

  return await insertFlatMembership(
    connectionString,
    societyId,
    input.flatId,
    input.userId,
    input.relationshipType,
    input.isPrimaryContact,
    input.validFrom
  );
}