import type { Client } from "pg";

export type CreateAuditLogInput = {
  societyId: string;
  userId: string;
  action: string;
  entityName: string;
  entityId: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
};

export async function createAuditLog(
  client: Client,
  input: CreateAuditLogInput
): Promise<void> {
  await client.query(
    `INSERT INTO audit_logs (
      society_id,
      user_id,
      action,
      entity_name,
      entity_id,
      old_values,
      new_values
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      input.societyId,
      input.userId,
      input.action,
      input.entityName,
      input.entityId,
      input.oldValues ?? null,
      input.newValues ?? null,
    ]
  );
}