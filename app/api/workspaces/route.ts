import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";

const workspaceSchema = z.object({
  name: z.string().trim().min(2).max(90),
  description: z.string().trim().max(240).optional().default(""),
  type: z.enum(["personal", "classroom", "debate_club"]).default("debate_club")
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ workspaces: [] });

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: {
      workspace: {
        include: {
          _count: {
            select: {
              sessions: true,
              members: true
            }
          }
        }
      }
    }
  });

  return NextResponse.json({
    workspaces: memberships.map((membership) => ({
      id: membership.workspace.id,
      name: membership.workspace.name,
      description: membership.workspace.description,
      type: membership.workspace.type,
      role: membership.role,
      sessions: membership.workspace._count.sessions,
      members: membership.workspace._count.members,
      createdAt: membership.workspace.createdAt
    }))
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to create a workspace." }, { status: 401 });
  }

  try {
    const input = workspaceSchema.parse(await request.json());
    const workspace = await prisma.workspace.create({
      data: {
        name: input.name,
        description: input.description,
        type: input.type,
        ownerId: user.id,
        members: {
          create: {
            userId: user.id,
            role: "owner"
          }
        }
      }
    });

    return NextResponse.json({ workspace });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to create workspace.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
