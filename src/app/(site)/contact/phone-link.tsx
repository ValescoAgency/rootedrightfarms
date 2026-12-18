"use client";

import { track } from "@vercel/analytics";

export function PhoneLink({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:+1${phone.replace(/\D/g, "")}`}
      onClick={() => track("phone_clicked")}
      className="text-sm font-medium text-[var(--color-ink-inverse)] hover:text-[var(--color-accent)] transition-colors"
    >
      {phone}
    </a>
  );
}
