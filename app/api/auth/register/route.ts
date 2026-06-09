import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { ensurePersonalWorkspace, setAuthCookie } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters.")
});

export async function POST(request: Request) {
  try {
    const input = registerSchema.parse(await request.json());
    const existing = await prisma.user.findUnique({
      where: { email: input.email }
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account already exists for this email." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: hashPassword(input.password)
      }
    });
    await ensurePersonalWorkspace(user.id, user.name);
    await setAuthCookie(user.id);

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create account.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
