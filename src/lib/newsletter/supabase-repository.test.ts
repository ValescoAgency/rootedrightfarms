import { afterEach, describe, expect, it, vi } from "vitest";
import { createInMemoryRateLimiter } from "@/lib/submissions/rate-limiter";
import { getNewsletterRepository } from "./supabase-repository";
import { subscribeEmail } from "./subscribe";

vi.mock("server-only", () => ({}));
const insert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/anon", () => ({
  createSupabaseAnonClient: () => ({
    from(table: string) {
      expect(table).toBe("newsletter_subscribers");
      return { insert };
    },
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  insert.mockReset();
});

function signup() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  return subscribeEmail(
    {
      repository: getNewsletterRepository(),
      provider: null,
      rateLimiter: createInMemoryRateLimiter({ max: 5, windowSeconds: 60 }),
    },
    { email: " QA@example.invalid ", source: "footer", ip: "127.0.0.1" },
  );
}

describe("Supabase newsletter signup without Resend", () => {
  it("saves a normalized signup without a fake provider ID", async () => {
    insert.mockResolvedValueOnce({ error: null });
    expect((await signup()).data).toEqual({ alreadySubscribed: false });
    expect(insert).toHaveBeenCalledWith({
      id: expect.any(String),
      email: "qa@example.invalid",
      source: "footer",
    });
  });

  it("recognizes a unique constraint conflict without reading the list", async () => {
    insert.mockResolvedValueOnce({ error: { code: "23505" } });
    expect((await signup()).data).toEqual({ alreadySubscribed: true });
  });

  it("never acknowledges a failed write as a subscription", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    insert.mockResolvedValueOnce({ error: { code: "42501" } });
    expect((await signup()).error?.code).toBe("storage_error");
  });
});
