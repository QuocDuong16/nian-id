import { env } from "@/server/env";
import { log } from "@/server/log";

type ContactNotification = {
  name: string;
  email: string;
  message: string;
  locale: "vi" | "en";
  projectSlug?: string | null;
  spamScore: number;
  receivedAt: Date;
};

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function buildContactNotificationText(input: ContactNotification) {
  const warning = input.spamScore > 0 ? " ⚠️ <i>spam suspect</i>" : "";
  const projectLine = input.projectSlug
    ? `\n🪐 Project: <b>${escapeHtml(input.projectSlug)}</b>`
    : "";
  return [
    `📩 <b>New contact message</b>${warning}`,
    `👤 ${escapeHtml(input.name)} — ${escapeHtml(input.email)}`,
    `🌐 Locale: ${input.locale.toUpperCase()} · 🕒 ${input.receivedAt.toISOString().slice(0, 16).replace("T", " ")} UTC${projectLine}`,
    "",
    escapeHtml(input.message.slice(0, 1500)),
  ].join("\n");
}

export function telegramConfigured() {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = env();
  return Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID);
}

/**
 * Fire-and-forget Telegram ping about a new contact message. Never throws:
 * a notification failure must not fail the contact submission itself.
 */
export async function sendContactNotification(input: ContactNotification): Promise<void> {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = env();
  if (!token || !chatId) return;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildContactNotificationText(input),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      log.warn("telegram: notification rejected", { status: response.status });
    }
  } catch (error) {
    log.warn("telegram: notification failed", { error });
  }
}
