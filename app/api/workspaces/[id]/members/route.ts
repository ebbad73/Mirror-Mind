import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

const memberSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  role: z.enum(["member", "coach", "teacher"]).default("member")
});

export async function POST(request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const { id } = await params;
  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: id, userId: user.id } }
  });
  if (!membership || !["owner", "teacher", "coach"].includes(membership.role)) {
    return NextResponse.json(
      { error: "You do not have permission to invite members." },
      { status: 403 }
    );
  }

  try {
    const input = memberSchema.parse(await request.json());
    const invitee = await prisma.user.findUnique({ where: { email: input.email } });
    if (!invitee) {
      return NextResponse.json(
        { error: "That user needs to create an account first." },
        { status: 404 }
      );
    }

    const member = await prisma.workspaceMember.upsert({
      where: {
        workspaceId_userId: { workspaceId: id, userId: invitee.id }
      },
      update: { role: input.role },
      create: {
        workspaceId: id,
        userId: invitee.id,
        role: input.role
      }
    });

    return NextResponse.json({ member });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to add member.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
