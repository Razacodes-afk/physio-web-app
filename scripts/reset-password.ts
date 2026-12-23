import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

function readEnvDatabaseUrl(): string | undefined {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return undefined;
  const line = fs
    .readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith("DATABASE_URL="));
  if (!line) return undefined;
  return line
    .slice(line.indexOf("=") + 1)
    .trim()
    .replace(/^["']|["']$/g, "");
}

function resolveDbUrl(): string {
  const envUrl = process.env.DATABASE_URL?.trim() || readEnvDatabaseUrl();
  if (envUrl) return envUrl;

  const appData = process.env.APPDATA;
  if (!appData) {
    throw new Error("DATABASE_URL or APPDATA must be set.");
  }
  const dbPath = path.join(appData, "PhysioClinic", "data", "clinic.db").replace(/\\/g, "/");
  return `file:${dbPath}`;
}

async function main() {
  const prisma = new PrismaClient({
    datasources: { db: { url: resolveDbUrl() } },
  });

  const rl = readline.createInterface({ input, output });
  try {
    const userArg = process.argv[2]?.trim();
    const passArg = process.argv[3];

    const username = userArg || (await rl.question("Account username: ")).trim();
    const newPassword = passArg || (await rl.question("New password (min 8 chars): "));

    if (!username || newPassword.length < 8) {
      throw new Error("Provide a valid username and a password of at least 8 characters.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const updated = await prisma.user.updateMany({
      where: { username },
      data: {
        passwordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    if (updated.count === 0) {
      throw new Error(`No user found with username: ${username}`);
    }

    console.log(`Password updated and lockout cleared for ${username}.`);
  } finally {
    await rl.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Reset failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});