import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "./db.js";

const demoUsers = [
  { name: "Bob", email: "bob.teacher@example.test", role: "teacher" },
  { name: "Alice", email: "alice.teacher@example.test", role: "teacher" },
  { name: "Joe", email: "joe.student@example.test", role: "student" },
  { name: "Jane", email: "jane.student@example.test", role: "student" },
  { name: "Sam", email: "sam.student@example.test", role: "student" },
];

if (process.env.NODE_ENV === "production") {
  throw new Error("Demo accounts cannot be seeded when NODE_ENV=production");
}
if (process.env.CONFIRM_DEMO_SEED !== "true") {
  throw new Error("Set CONFIRM_DEMO_SEED=true to create or update demo accounts");
}
if (!process.env.DEMO_PASSWORD) {
  throw new Error("Set DEMO_PASSWORD to the shared password for demo accounts");
}
if (Buffer.byteLength(process.env.DEMO_PASSWORD, "utf8") > 72) {
  throw new Error("DEMO_PASSWORD must not exceed 72 UTF-8 bytes");
}

try {
  const passwordHash = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const user of demoUsers) {
      await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (lower(email))
         DO UPDATE SET name = EXCLUDED.name,
                       password_hash = EXCLUDED.password_hash,
                       role = EXCLUDED.role`,
        [user.name, user.email, passwordHash, user.role],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(`Seeded ${demoUsers.length} demo accounts.`);
  for (const { name, email, role } of demoUsers) {
    console.log(`${role}: ${name} <${email}>`);
  }
} catch (error) {
  console.error("Demo account seeding failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
