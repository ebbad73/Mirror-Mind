import { describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { rateLimit } from "@/lib/rate-limit";
import { toReactFlowElements } from "@/lib/utils/argument-map";
import type { ArgumentMapJson } from "@/lib/validation/schemas";

describe("authentication helpers", () => {
  it("hashes and verifies passwords without storing plaintext", () => {
    const hash = hashPassword("correct horse battery staple");

    expect(hash).not.toContain("correct horse");
    expect(verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(verifyPassword("wrong password", hash)).toBe(false);
  });
});

describe("rate limit backend", () => {
  it("uses local fallback when Redis REST settings are absent", async () => {
    vi.stubEnv("REDIS_REST_URL", "");
    vi.stubEnv("REDIS_REST_TOKEN", "");
    const request = new Request("http://localhost/test", {
      headers: { "x-real-ip": `test-${Date.now()}` }
    });

    const first = await rateLimit(request, "unit", { limit: 1, windowMs: 1000 });
    const second = await rateLimit(request, "unit", { limit: 1, windowMs: 1000 });

    expect(first.backend).toBe("memory");
    expect(first.limited).toBe(false);
    expect(second.limited).toBe(true);
  });
});

describe("automatic argument map layout", () => {
  it("places child reasoning nodes below parent claims", () => {
    const map: ArgumentMapJson = {
      nodes: [
        { id: "claim", type: "claim", label: "Claim", description: "Main" },
        { id: "reason", type: "reason", label: "Reason", description: "Support" },
        {
          id: "assumption",
          type: "assumption",
          label: "Assumption",
          description: "Hidden premise"
        },
        {
          id: "counter",
          type: "counterargument",
          label: "Counter",
          description: "Challenge"
        }
      ],
      edges: [
        { id: "e1", source: "claim", target: "reason", label: "supports" },
        { id: "e2", source: "reason", target: "assumption", label: "assumes" },
        { id: "e3", source: "counter", target: "claim", label: "challenges" }
      ]
    };
    const { nodes, edges } = toReactFlowElements(map);
    const byId = new Map(nodes.map((node) => [node.id, node]));

    expect(byId.get("reason")?.position.y).toBeGreaterThan(
      byId.get("claim")?.position.y ?? 0
    );
    expect(byId.get("assumption")?.position.y).toBeGreaterThan(
      byId.get("reason")?.position.y ?? 0
    );
    expect(edges.find((edge) => edge.id === "e3")?.animated).toBe(true);
  });
});
