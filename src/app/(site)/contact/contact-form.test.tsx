import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { track } from "@vercel/analytics";
import { ContactForm } from "./contact-form";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
vi.mock("./actions", () => ({
  submitContactAction: async () => ({
    data: null,
    error: {
      code: "invalid_input",
      fields: { licenseNumber: "License required" },
    },
  }),
}));

it("keeps the registration category and answers after an invalid submission", async () => {
  render(<ContactForm defaultInquiry="general" />);
  const category = screen.getByRole("combobox");
  fireEvent.change(category, { target: { value: "dispensary-registration" } });
  const name = screen.getByLabelText("Name");
  fireEvent.change(name, { target: { value: "QA Test" } });
  fireEvent.submit(category.closest("form")!);
  await screen.findByText("License required");
  expect(category).toHaveValue("dispensary-registration");
  expect(name).toHaveValue("QA Test");
  expect(track).not.toHaveBeenCalled();
});
