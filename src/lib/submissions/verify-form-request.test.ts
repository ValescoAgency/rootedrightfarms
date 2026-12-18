import { afterEach, describe, expect, it, vi } from "vitest";
import { checkBotId } from "botid/server";
import { submitContactAction } from "@/app/(site)/contact/actions";
import { submitEmploymentAction } from "@/app/(site)/employment/actions";
import { subscribeNewsletterAction } from "@/app/actions/newsletter";

vi.mock("server-only", () => ({}));
vi.mock("botid/server", () => ({ checkBotId: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe.each([
  ["contact", submitContactAction, "invalid_input"],
  ["employment", submitEmploymentAction, "invalid_input"],
  ["newsletter", subscribeNewsletterAction, "invalid_email"],
] as const)("%s BotID verification", (_, submit, validationError) => {
  it("rejects bots before processing the form", async () => {
    vi.mocked(checkBotId).mockResolvedValueOnce({
      isBot: true,
      isHuman: false,
      isVerifiedBot: false,
      bypassed: false,
    });
    const result = await submit(null, new FormData());
    expect(result.error?.code).toBe("verification_failed");
  });

  it("does not accept submissions when the check fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(checkBotId).mockRejectedValueOnce(new Error("Unavailable"));
    const result = await submit(null, new FormData());
    expect(result.error?.code).toBe("verification_failed");
  });

  it("continues to validation for humans", async () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", "test-only-form-key");
    vi.mocked(checkBotId).mockResolvedValueOnce({
      isBot: false,
      isHuman: true,
      isVerifiedBot: false,
      bypassed: false,
    });
    const result = await submit(null, new FormData());
    expect(result.error?.code).toBe(validationError);
  });
});
