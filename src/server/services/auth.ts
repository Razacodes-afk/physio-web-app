import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;

export interface LoginResult {
  ok: boolean;
  reason?: "locked" | "invalid";
  user?: { id: string; username: string };
}

export async function getUserByUsername(username: string) {
  return db.user.findUnique({ where: { username } });
}

export async function hasUser(): Promise<boolean> {
  const count = await db.user.count();
  return count > 0;
}

export async function getFirstUser() {
  return db.user.findFirst({ orderBy: { createdAt: "asc" } });
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<LoginResult> {
  const user = await db.user.findUnique({ where: { username } });
  if (!user) return { ok: false, reason: "invalid" };

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return { ok: false, reason: "locked" };
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const locked = attempts >= MAX_LOGIN_ATTEMPTS;
    await db.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: attempts,
        lockedUntil: locked
          ? new Date(Date.now() + LOCK_MINUTES * 60_000)
          : null,
      },
    });
    return { ok: false, reason: locked ? "locked" : "invalid" };
  }

  await db.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });
  return { ok: true, user: { id: user.id, username: user.username } };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function setupUser(
  username: string,
  password: string,
): Promise<{ id: string; username: string }> {
  const exists = await db.user.count();
  if (exists > 0) throw new Error("Account already exists");
  if (username.length < 3) throw new Error("Username must be at least 3 characters");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  const hash = await hashPassword(password);
  const user = await db.user.create({
    data: { username, passwordHash: hash },
  });
  return { id: user.id, username: user.username };
}

export async function changePassword(
  userId: string,
  current: string,
  next: string,
): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");
  const valid = await bcrypt.compare(current, user.passwordHash);
  if (!valid) throw new Error("Current password is incorrect");
  const hash = await hashPassword(next);
  await db.user.update({ where: { id: userId }, data: { passwordHash: hash } });
}

// New function for username update
export async function updateUsername(
  userId: string,
  newUsername: string,
  currentPassword: string,
): Promise<void> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  // verify current password
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new Error("Current password is incorrect");

  // check uniqueness: username must be unique across all users except this one
  const existing = await db.user.findUnique({
    where: { username: newUsername },
  });
  if (existing && existing.id !== userId) {
    throw new Error("Username already taken");
  }

  // update
  await db.user.update({
    where: { id: userId },
    data: { username: newUsername },
  });
}