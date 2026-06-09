import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(async ({ data }) => ({
    id: "test-session",
    ...data
  })),
  lookupCitations: vi.fn(async () => ({
    status: "ready",
    generatedAt: "2026-06-05T00:00:00.000Z",
    queries: ["attendance policy discipline"],
    providerIssues: [],
    sources: [
      {
        id: "src-attendance",
        title: "Attendance and student outcomes",
        authors: ["A. Researcher"],
        publisher: "Journal of Education",
        year: 2024,
        url: "https://doi.org/10.1234/example",
        doi: "10.1234/example",
        sourceType: "journal",
        credibility: "high",
        relevance: 88,
        stance: "supports",
        matchedClaim: "Strict attendance policies support discipline.",
        summary: "Journal of Education returned this as supporting evidence.",
        retrievedAt: "2026-06-05T00:00:00.000Z"
      }
    ]
  })),
  unavailableCitationReport: vi.fn((reason: string) => ({
    status: "unavailable",
    generatedAt: "2026-06-05T00:00:00.000Z",
    queries: [],
    providerIssues: [reason],
    sources: []
  }))
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    session: {
      create: mocks.createSession
    }
  }
}));

vi.mock("@/lib/citations/lookup", () => ({
  lookupCitations: mocks.lookupCitations,
  unavailableCitationReport: mocks.unavailableCitationReport
}));

vi.mock("@/lib/auth/session", () => ({
  ensurePersonalWorkspace: vi.fn(),
  getCurrentUser: vi.fn(async () => null),
  memberWorkspaceIds: vi.fn(() => [])
}));

describe("POST /api/analyze", () => {
  beforeEach(() => {
    mocks.createSession.mockClear();
    mocks.lookupCitations.mockClear();
    mocks.unavailableCitationReport.mockClear();
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("CITATION_LOOKUP_ENABLED", "true");
  });

  it("validates input, creates a session, and returns analysis", async () => {
    const { POST } = await import("@/app/api/analyze/route");
    const request = new Request("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify({
        text: "University attendance policy should be strict because students need discipline and clear expectations.",
        mode: "academic",
        opponentType: "professor"
      }),
      headers: { "Content-Type": "application/json" }
    });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.sessionId).toBe("test-session");
    expect(json.analysis.mainClaim).toContain("University attendance policy");
    expect(json.analysis.citations.sources[0].title).toBe(
      "Attendance and student outcomes"
    );
    expect(mocks.lookupCitations).toHaveBeenCalledOnce();
    expect(mocks.createSession).toHaveBeenCalledOnce();
    expect(mocks.createSession.mock.calls[0][0].data.citationStatus).toBe("ready");
    expect(mocks.createSession.mock.calls[0][0].data.citationReportJson).toContain(
      "Attendance and student outcomes"
    );
  });

  it("rejects short input", async () => {
    const { POST } = await import("@/app/api/analyze/route");
    const request = new Request("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify({
        text: "Too short",
        mode: "debate",
        opponentType: "logical_critic"
      }),
      headers: { "Content-Type": "application/json" }
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});
