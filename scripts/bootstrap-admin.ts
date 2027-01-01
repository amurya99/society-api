
import pg from "pg";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { hashPassword } from "../src/utils/password.ts";

const connectionString =
  process.env.CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE;

if (!connectionString) {
  throw new Error("Database connection variable is missing.");
}

async function askHidden(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Password input requires an interactive terminal.");
  }

  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");

  return new Promise((resolve, reject) => {
    let value = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Password input cancelled."));
          return;
        }

        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(value);
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          continue;
        }

        if (character >= " " && character !== "\u007f") {
          value += character;
        }
      }
    };

    stdin.on("data", onData);
  });
}

const readline = createInterface({ input: stdin, output: stdout });

let mobileNumber: string;

try {
  mobileNumber = (
    await readline.question(
      "Enter admin mobile number (E.164 format, e.g. +919876543210): "
    )
  ).trim();
} finally {
  readline.close();
}

if (!/^\+[1-9]\d{7,14}$/.test(mobileNumber)) {
  throw new Error("Invalid mobile number. Use E.164 format.");
}

const adminPassword = await askHidden("Enter admin password (hidden): ");

if (adminPassword.length < 12) {
  throw new Error("Password must contain at least 12 characters.");
}

const passwordHash = await hashPassword(adminPassword);

const client = new pg.Client({ connectionString });

let connected = false;
let transactionStarted = false;

try {
  await client.connect();
  connected = true;

  await client.query("BEGIN");
  transactionStarted = true;

  await client.query(`
    LOCK TABLE societies, users, society_user_roles
    IN EXCLUSIVE MODE
  `);

  const existing = await client.query(`
    SELECT
      EXISTS (SELECT 1 FROM societies) AS has_societies,
      EXISTS (SELECT 1 FROM users) AS has_users,
      EXISTS (SELECT 1 FROM society_user_roles) AS has_memberships
  `);

  const state = existing.rows[0];

  if (
    state.has_societies ||
    state.has_users ||
    state.has_memberships
  ) {
    throw new Error("Bootstrap refused: database is not empty.");
  }

  const societyResult = await client.query(
    `INSERT INTO societies (society_name)
     VALUES ($1)
     RETURNING society_id`,
    ["Swapnalok"]
  );

  const societyId = societyResult.rows[0].society_id;

  const userResult = await client.query(
    `INSERT INTO users
       (full_name, mobile_number, password_hash, is_active)
     VALUES ($1, $2, $3, TRUE)
     RETURNING user_id`,
    ["Swapnalok Admin", mobileNumber, passwordHash]
  );

  const userId = userResult.rows[0].user_id;

  await client.query(
    `INSERT INTO society_user_roles (society_id, user_id, role)
     VALUES ($1, $2, $3)`,
    [societyId, userId, "ADMIN"]
  );

  await client.query("COMMIT");
  transactionStarted = false;

  console.log("\nInitial setup completed successfully!");
  console.log("Society:", "Swapnalok");
  console.log("Admin:", "Swapnalok Admin");
  console.log("Society ID:", societyId);
  console.log("Admin User ID:", userId);
} catch (error) {
  if (transactionStarted) {
    try {
      await client.query("ROLLBACK");
    } catch {
      console.error("Warning: Database rollback failed.");
    }
  }

  console.error(
    "Bootstrap failed:",
    error instanceof Error ? error.message : String(error)
  );

  process.exitCode = 1;
} finally {
  if (connected) {
    await client.end();
  }
}
