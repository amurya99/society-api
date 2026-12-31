import { Client } from "pg";

export function createDbClient(connectionString: string): Client {
  return new Client({
    connectionString,
  });
}
