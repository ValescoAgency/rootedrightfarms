import { initBotId } from "botid/client/core";

// Next.js posts server actions to the current page. The newsletter form
// appears in the shared site footer, including on individual strain pages.
const formPages = [
  "/",
  "/about",
  "/contact",
  "/employment",
  "/privacy",
  "/services",
  "/strains",
  "/strains/*",
  "/terms",
];

initBotId({
  protect: formPages.map((path) => ({ path, method: "POST" })),
});
