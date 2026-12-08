import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const { referenceFromToken, ticketTokenFor } = await import("./ticket-link");

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-that-is-long-enough-for-tests";
});

describe("ticket links", () => {
  it("reads the reference back from a genuine link", () => {
    expect(referenceFromToken(ticketTokenFor("GRB-ZH34GV"))).toBe("GRB-ZH34GV");
  });

  it("rejects a link with the reference swapped for another booking", () => {
    const signature = ticketTokenFor("GRB-ZH34GV").split(".")[1];
    expect(referenceFromToken(`GRB-AAAAAA.${signature}`)).toBeNull();
  });

  it("rejects a bare reference with no signature", () => {
    expect(referenceFromToken("GRB-ZH34GV")).toBeNull();
    expect(referenceFromToken("GRB-ZH34GV.")).toBeNull();
  });

  it("rejects a tampered signature", () => {
    const token = ticketTokenFor("GRB-ZH34GV");
    const tampered = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A");
    expect(referenceFromToken(tampered)).toBeNull();
  });
});
