import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, memberWorkspaceIds } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

const commentSchema = z.object({
  body: z.string().trim().min(2).max(1000)
});

async function canAccessSession(sessionId: string) {
  const user = await getCurrentUser();
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    select: { userId: true, workspaceId: true }
  });
  if (!session) return { user, allowed: false };
  if (!session.userId && !session.workspaceId) return { user, allowed: true };
  if (!user) return { user, allowed: false };
  if (session.userId === user.id) return { user, allowed: true };
  const workspaceIds = memberWorkspaceIds(user);
  return {
    user,
    allowed: Boolean(session.workspaceId && workspaceIds.includes(session.workspaceId))
  };
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const access = await canAccessSession(id);
  if (!access.allowed) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const comments = await prisma.sessionComment.findMany({
    where: { sessionId: id },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { name: true, email: true } } }
  });
  return NextResponse.json({ comments });
}

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const access = await canAccessSession(id);
  if (!access.allowed || !access.user) {
    return NextResponse.json(
      { error: "Sign in to comment on this session." },
      { status: 401 }
    );
  }

  try {
    const input = commentSchema.parse(await request.json());
    const comment = await prisma.sessionComment.create({
      data: {
        sessionId: id,
        userId: access.user.id,
        body: input.body
      },
      include: { user: { select: { name: true, email: true } } }
    });
    return NextResponse.json({ comment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save comment.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
