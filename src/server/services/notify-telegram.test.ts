import { describe, expect, test } from "bun:test";
import { buildContactNotificationText } from "./notify-telegram";

describe("buildContactNotificationText", () => {
  const base = {
    name: "Nian Nguyen",
    email: "nian@example.com",
    message: "Xin chào <hệ mặt trời> & mọi người!",
    locale: "vi" as const,
    spamScore: 0,
    receivedAt: new Date(Date.UTC(2026, 0, 15, 9, 30)),
  };

  test("escapes HTML in user-provided content", () => {
    const text = buildContactNotificationText(base);
    expect(text).toContain("Xin chào &lt;hệ mặt trời&gt; &amp; mọi người!");
    expect(text).not.toContain("<hệ mặt trời>");
    expect(text).toContain("👤 Nian Nguyen — nian@example.com");
  });

  test("marks spam suspects and includes the project slug", () => {
    const text = buildContactNotificationText({ ...base, spamScore: 10, projectSlug: "nian-id" });
    expect(text).toContain("spam suspect");
    expect(text).toContain("🪐 Project: <b>nian-id</b>");
  });

  test("omits the project line for general messages", () => {
    const text = buildContactNotificationText(base);
    expect(text).not.toContain("Project:");
  });
});
