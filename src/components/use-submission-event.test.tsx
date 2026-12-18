import { StrictMode } from "react";
import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { track } from "@vercel/analytics";
import { useSubmissionEvent } from "./use-submission-event";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
afterEach(() => vi.clearAllMocks());

it.each(["employment_submitted", "newsletter_submitted"] as const)(
  "tracks %s once on success with no form data",
  (event) => {
    const { rerender } = renderHook(
      (accepted: boolean) => useSubmissionEvent(event, accepted),
      { initialProps: false, wrapper: StrictMode },
    );
    expect(track).not.toHaveBeenCalled();
    rerender(true);
    rerender(true);
    expect(track).toHaveBeenCalledExactlyOnceWith(event);
  },
);

it("tracks only the contact inquiry category, even under Strict Mode", () => {
  renderHook(() => useSubmissionEvent("contact_submitted", true, "wholesale"), {
    wrapper: StrictMode,
  });
  expect(track).toHaveBeenCalledExactlyOnceWith("contact_submitted", {
    inquiry_type: "wholesale",
  });
});
