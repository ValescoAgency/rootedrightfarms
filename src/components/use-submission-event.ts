"use client";

import { useEffect, useRef } from "react";
import { track } from "@vercel/analytics";
import type { InquiryType } from "@/lib/submissions/types";

type SubmissionEvent =
  | "contact_submitted"
  | "employment_submitted"
  | "newsletter_submitted";

// Each form replaces itself with a confirmation once the server accepts it.
// Only the public inquiry category may accompany a submission event.
export function useSubmissionEvent(
  event: SubmissionEvent,
  accepted: boolean,
  inquiryType?: InquiryType,
) {
  const tracked = useRef(false);
  useEffect(() => {
    if (!accepted || tracked.current) return;
    tracked.current = true;
    if (inquiryType) {
      track(event, { inquiry_type: inquiryType });
    } else {
      track(event);
    }
  }, [accepted, event, inquiryType]);
}
