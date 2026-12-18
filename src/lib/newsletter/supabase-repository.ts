import "server-only";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseAnonClient } from "@/lib/supabase/anon";
import {
  createInMemoryNewsletterRepository,
  type NewsletterRepository,
} from "./repository";

export function getNewsletterRepository(): NewsletterRepository {
  if (
    process.env.NODE_ENV !== "production" &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  ) {
    return createInMemoryNewsletterRepository();
  }

  return {
    async upsertByEmail(email, source) {
      // Public signups have INSERT only. Never read the subscriber list.
      const id = randomUUID();
      const { error } = await createSupabaseAnonClient()
        .from("newsletter_subscribers")
        .insert({ id, email, source });
      if (error?.code === "23505") {
        return { alreadyExisted: true, subscriber: null };
      }
      if (error) throw new Error("Newsletter insert failed");
      return {
        alreadyExisted: false,
        subscriber: {
          id,
          email,
          source,
          resendContactId: null,
          createdAt: new Date().toISOString(),
        },
      };
    },
    async setResendContactId(id, contactId) {
      // Only the optional provider sync needs elevated update access.
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key =
        process.env.SUPABASE_SECRET_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !key) throw new Error("Newsletter sync credentials missing");
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await client
        .from("newsletter_subscribers")
        .update({ resend_contact_id: contactId })
        .eq("id", id);
      if (error) throw new Error("Newsletter sync update failed");
    },
  };
}
