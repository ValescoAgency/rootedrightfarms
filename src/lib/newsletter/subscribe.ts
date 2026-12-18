import { z } from "zod";
import type { NewsletterProvider } from "./provider";
import type { NewsletterRepository } from "./repository";
import type { RateLimiter } from "@/lib/submissions/rate-limiter";
import type { SubscribeEnvelope } from "./types";

const emailSchema = z.string().trim().toLowerCase().email();

export interface SubscribeDeps {
  repository: NewsletterRepository;
  provider: NewsletterProvider | null;
  rateLimiter: RateLimiter;
  /** Callable used to schedule the single retry — swappable for tests. */
  delay?: (ms: number) => Promise<void>;
}

export interface SubscribeRequest {
  email: unknown;
  ip: string;
  source?: string;
}

const RETRY_DELAY_MS = 400;

export async function subscribeEmail(
  deps: SubscribeDeps,
  req: SubscribeRequest,
): Promise<SubscribeEnvelope> {
  const parsed = emailSchema.safeParse(req.email);
  if (!parsed.success) {
    return {
      data: null,
      error: { code: "invalid_email", message: "Enter a valid email." },
    };
  }

  const rate = deps.rateLimiter.check(req.ip);
  if (!rate.allowed) {
    return {
      data: null,
      error: {
        code: "rate_limited",
        message: `Too many attempts. Try again in ${rate.retryAfterSeconds}s.`,
      },
    };
  }

  let saved;
  try {
    saved = await deps.repository.upsertByEmail(
      parsed.data,
      req.source ?? null,
    );
  } catch {
    console.error("[newsletter] Could not save signup");
    return {
      data: null,
      error: {
        code: "storage_error",
        message: "Could not save your signup. Please try again.",
      },
    };
  }

  const { subscriber, alreadyExisted } = saved;
  if (!deps.provider || !subscriber || subscriber.resendContactId) {
    return { data: { alreadySubscribed: alreadyExisted }, error: null };
  }

  // Storage is authoritative. Retry the failed step without adding the
  // same contact twice if only the Supabase update failed.
  let contactId: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      contactId ??= (await deps.provider.addContact(subscriber.email)).contactId;
      await deps.repository.setResendContactId(subscriber.id, contactId);
      break;
    } catch {
      if (attempt === 0) {
        console.warn("[newsletter] provider sync failed, retrying once");
        await (deps.delay ?? defaultDelay)(RETRY_DELAY_MS);
      } else {
        console.error("[newsletter] provider sync failed; signup saved");
      }
    }
  }

  return {
    data: { alreadySubscribed: alreadyExisted },
    error: null,
  };
}

function defaultDelay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
