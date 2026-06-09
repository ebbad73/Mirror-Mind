import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db/prisma";

export const AUTH_COOKIE = "mirrormind_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

type SessionPayload = {
  userId: string;
  issuedAt: number;
};

function authSecret() {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "mirrormind-local-development-secret-change-me"
  );
}

function encodePayload(payload: SessionPayload) {
  return Buffer.from(JSON.stringify(payload)).toString("base64url");
}

function sign(value: string) {
  return createHmac("sha256", authSecret()).update(value).digest("base64url");
}

function verifySignature(value: string, signature: string) {
  const expected = sign(value);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);
  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export function createSessionToken(userId: string) {
  const payload = encodePayload({ userId, issuedAt: Date.now() });
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !verifySignature(payload, signature)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.userId || typeof parsed.userId !== "string") return null;
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export async function setAuthCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const payload = readSessionToken(cookieStore.get(AUTH_COOKIE)?.value);
  if (!payload) return null;

  return prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      name: true,
      email: true,
      memberships: {
        select: {
          role: true,
          workspace: {
            select: {
              id: true,
              name: true,
              type: true
            }
          }
        },
        orderBy: { createdAt: "asc" }
      }
    }
  });
}

export async function ensurePersonalWorkspace(userId: string, name?: string | null) {
  const existing = await prisma.workspaceMember.findFirst({
    where: {
      userId,
      workspace: { type: "personal", ownerId: userId }
    },
    include: { workspace: true }
  });
  if (existing) return existing.workspace;

  return prisma.workspace.create({
    data: {
      name: `${name || "My"} Workspace`,
      type: "personal",
      ownerId: userId,
      members: {
        create: {
          userId,
          role: "owner"
        }
      }
    }
  });
}

export function memberWorkspaceIds(
  user: Awaited<ReturnType<typeof getCurrentUser>>
) {
  return user?.memberships.map((membership) => membership.workspace.id) ?? [];
}
