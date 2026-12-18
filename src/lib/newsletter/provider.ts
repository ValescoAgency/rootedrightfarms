export interface NewsletterProvider {
  /**
   * Add a contact to the external newsletter provider.
   * Returns the provider-assigned contact id so it can be mirrored locally.
   * Throws on failure — the caller decides retry/persistence semantics.
   */
  addContact(email: string): Promise<{ contactId: string }>;
}

/** Resend Audiences provider. */
export function createResendAudiencesProvider(params: {
  apiKey: string;
  audienceId: string;
}): NewsletterProvider {
  return {
    async addContact(email) {
      const { Resend } = await import("resend");
      const client = new Resend(params.apiKey);
      const res = await client.contacts.create({
        email,
        audienceId: params.audienceId,
        unsubscribed: false,
      });
      if (res.error) {
        throw new Error(`Resend contacts.create failed: ${res.error.message}`);
      }
      const id = res.data?.id;
      if (!id) {
        throw new Error("Resend contacts.create returned no contact id");
      }
      return { contactId: id };
    },
  };
}
