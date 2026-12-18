import { checkBotId } from "botid/server";

export async function verifyFormRequest() {
  try {
    const verification = await checkBotId();
    if (!verification.isBot) return null;
  } catch {
    // Do not log request headers, form fields, or verification tokens.
    console.error("[forms] BotID verification unavailable");
  }

  return {
    data: null,
    error: {
      code: "verification_failed",
      message:
        "We couldn't verify this submission. Refresh the page and try again.",
    },
  };
}
