import { describe, expect, test } from "bun:test";
import { buildContactNotificationText } from "./notify-telegram";

describe("buildContactNotificationText", () => {
  const base = {
    messageId: "12345678-aaaa-4bbb-8ccc-1234567890ab",
    locale: "vi" as const,
    spamScore: 0,
    receivedAt: new Date(Date.UTC(2026, 0, 15, 9, 30)),
  };

  test("omits sender name, email and message content", () => {
    const text = buildContactNotificationText(base);
    expect(text).toContain("New contact message");
    expect(text).toContain("#12345678");
    expect(text).toContain("No personal data is sent through Telegram");
    expect(text).not.toContain("@");
    expect(text).not.toContain("Xin chào");
  });

  test("marks spam suspects and escapes the project slug", () => {
    const text = buildContactNotificationText({
      ...base,
      spamScore: 10,
      projectSlug: "nian-id<script>",
    });
    expect(text).toContain("spam suspect");
    expect(text).toContain("Project: <b>nian-id&lt;script&gt;</b>");
    expect(text).not.toContain("<script>");
  });

  test("omits the project line for general messages", () => {
    const text = buildContactNotificationText(base);
    expect(text).not.toContain("Project:");
  });
});
