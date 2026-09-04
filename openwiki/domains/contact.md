---
type: Domain
title: Contact System
description: Honest contact form with HMAC-signed tokens, same-origin check, rate limiting, spam scoring, and inbox management.
---

# Contact System

The contact form at `/[locale]` is designed to be honest with users ("not a chatbot") while providing robust server-side anti-spam protection. It lives in three layers:

1. **Client**: `/src/features/contact/contact-panel.tsx` — Dialog with form fields
2. **Service**: `/src/server/services/contact-token.ts` — HMAC token creation and verification, client hashing
3. **API**: `/src/app/api/contact/route.ts` — POST handler with validation, rate limiting, spam scoring, and a fire-and-forget Telegram notification

When both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set, the contact API calls `sendContactNotification()` from `/src/server/services/notify-telegram.ts` via Next.js `after()` so the Telegram ping never adds latency to the submission response. The notification includes the sender's name, email, locale, timestamp, project slug (if any), and a spam-suspect warning when applicable.

## Request flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js SSR
    participant A as Contact API
    participant DB as PostgreSQL
    participant TG as Telegram

    B->>N: GET /vi (page load)
    N->>N: createContactToken() HMAC timestamp
    N-->>B: Render form with embedded token

    B->>B: Fill form (dwell time accumulated)
    B->>A: POST /api/contact
    A->>A: Same-origin check
    A->>A: Zod validation
    A->>A: Token verification (HMAC, age too old or dwell too short rejects)
    A->>A: Honeypot check (website field)
    A->>DB: consumeRateLimit(15min/5, 24h/20)
    A->>DB: Insert contact_message with spam_score
    A-->>B: { ok: true }
    Note over A,TG: after() fires Telegram notification (fire-and-forget)
    A->>TG: sendContactNotification()
```

## Anti-spam layers

| Layer | Mechanism | Location |
|---|---|---|
| Same-origin | Reject if `Origin` header does not match `APP_URL` | `route.ts:52` |
| Zod validation | Reject invalid email, short/long messages, etc. | `route.ts:8-19` |
| Form token | HMAC-signed timestamp, verified server-side; rejects tokens > 2h old or submitted < 3s after creation | `contact-token.ts` |
| Honeypot | Hidden `website` field; filled → spam score +10 | `route.ts:80` |
| Dwell check | Submission < 3s after token creation → spam score +5 | `route.ts:80` |
| Rate limiting | Per-client hash: 5 submissions per 15 min, 20 per day | `route.ts:69-78` |
| Spam scoring | Score > 0 → status=`spam`; messages still stored | `route.ts:91-98` |

## Rate limiting

Uses window-bucketed upserts:

- `windowStart` is computed as `floor(now / windowDuration) * windowDuration`
- `ON CONFLICT` increments the counter; returns the new count
- Two active windows: 15 minutes (limit 5) and 24 hours (limit 20)
- Client identity is HMAC-hashed IP (raw IP never stored)

## Inbox management

Messages are viewable in the admin CMS at `/admin/messages`. Statuses:

| Status | Meaning |
|---|---|
| `new` | Unread, low spam score |
| `read` | Marked read by admin |
| `replied` | Admin replied |
| `archived` | Archived |
| `spam` | Auto-flagged or manually marked |

Admins can change message status via the `MessageStatusForm` component using the `setMessageStatus` Server Action.

## Telegram notifications

When `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are configured, a fire-and-forget Telegram ping is sent after every successful contact submission via Next.js `after()`. The notification is HTML-formatted with name, email, locale, timestamp, project slug (if any), and spam-score warning. A failure never blocks the submission — errors are logged at `warn` level.

Source: `/src/server/services/notify-telegram.ts` (called from `/src/app/api/contact/route.ts`).

## Admin actions for contact

From `/src/app/admin/(protected)/actions.ts`:

- `setMessageStatus` — Update message status (new/read/replied/archived/spam)
