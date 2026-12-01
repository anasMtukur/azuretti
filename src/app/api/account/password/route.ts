import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { getDb } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { getAccountUser } from "@/lib/auth/account";
import { passwordChangeSchema } from "@/lib/account";

const db = getDb();
const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(req: Request) {
  const user = await getAccountUser();
  if (!user) return bad("You are not signed in.", 401);

  const parsed = passwordChangeSchema.safeParse(await req.json());
  if (!parsed.success) return bad(parsed.error.issues[0].message);
  const { currentPassword, newPassword } = parsed.data;

  const row = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    columns: { password: true },
  });
  if (!row?.password) return bad("This account has no password set.");

  // 400 rather than 401, so the client doesn't read it as an expired session
  if (!(await bcrypt.compare(currentPassword, row.password))) {
    return bad("Your current password is incorrect.");
  }
  if (currentPassword === newPassword) {
    return bad("Choose a password different from your current one.");
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ password: hashed, updatedAt: new Date() }).where(eq(users.id, user.id));
    // Any pending "forgot password" links stop working
    await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));
  });

  return NextResponse.json({ success: true });
}