# Contact System

## Overview

The contact system is an honest, transparent contact form designed to resist spam without relying on CAPTCHAs or third-party services. It's presented as a chat-style panel labeled "Chat with Nian" with the disclaimer "this is not a chatbot."

## Architecture

```
[Client] <-> [Server Action / API Route] <-> [PostgreSQL]
    │                                              │
    │                                    contact_messages table
    │                                    contact_rate_limits table
    │
    └── Server-generated signed token
        (created at page render time)
```

### Flow

1. **Page load** — `createContactToken()` is called server-side, generates an HMAC-SHA256 signed timestamp token
2. **User submits form** — The token, along with form fields, is sent to `POST /api/contact`
3. **Server validates** — Token signature + age, same-origin, Zod schema, rate limits, spam score
4. **Message stored** — Inserted into `contact_messages` with status `new` or `spam`

## Spam Prevention Layers

| Layer                  | Details                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Signed dwell token** | HMAC-SHA256 timestamp token, valid for 2 hours. Token must be created after page render (bots that submit instantly get flagged) |
| **Same-origin check**  | The `Origin` header must match `APP_URL`                                                                                         |
| **Honeypot field**     | Hidden `website` field — if filled, high spam score                                                                              |
| **Rate limiting**      | 5 submissions per 15-minute window, 20 per day (sliding window)                                                                  |
| **Spam scoring**       | Honeypot filled (+10), submitted within 3 seconds (+5) — score > 0 marks as `spam`                                               |
| **Project validation** | If a `projectId` is provided, it must reference an existing project                                                              |
| **IP privacy**         | IP is never stored raw; only HMAC-SHA256 hash is kept                                                                            |
| **Zod validation**     | All fields validated server-side (name 2-80 chars, email valid + normalized to lowercase, message 10-2000 chars)                 |

## Token System (`src/server/services/contact-token.ts`)

```typescript
createContactToken()  →  "timestamp.signature"  (called during SSR)
verifyContactToken()  →  issuedAt | null         (called on submission)
```

- Uses `CONTACT_HASH_SECRET` env var as HMAC key
- Token expires after 2 hours
- Constant-time comparison prevents timing attacks
- `extra` field check prevents token stuffing (must have exactly 2 dot-separated parts)

## Rate Limiting (`contactRateLimits` table)

Each rate limit is tracked by client hash, window size, and window start:

- **15-minute window**: max 5 submissions
- **24-hour window**: max 20 submissions

Uses PostgreSQL `ON CONFLICT DO UPDATE` to atomically increment counters.

## Data Model

```sql
contact_messages
  id (uuid PK)
  locale, name, email, message
  project_id → projects.id (nullable)
  status (new | read | replied | archived | spam)
  spam_score (integer)
  client_hash (text, HMAC-SHA256)
  source_path (text)
  read_at, replied_at, archived_at, created_at

contact_rate_limits
  client_hash (PK)
  window_minutes (PK)
  window_start (PK)
  count, expires_at
```

## Admin Inbox

Messages appear in the admin at `/admin/messages` with:

- Status management (new → read → replied → archived)
- Spam classification
- Project context (if message referenced a project)

## Key Files

| File                                     | Purpose                                                        |
| ---------------------------------------- | -------------------------------------------------------------- |
| `src/app/api/contact/route.ts`           | Contact form POST handler                                      |
| `src/server/services/contact-token.ts`   | Token creation + verification                                  |
| `src/features/contact/contact-panel.tsx` | Client-side contact form UI                                    |
| `src/db/schema/index.ts`                 | `contact_messages` and `contact_rate_limits` table definitions |

## Important Considerations for Changes

- **`CONTACT_HASH_SECRET` must be at least 32 characters** — validated in `env.ts`
- **Rate limit windows are aligned** — `windowStart()` floors to the nearest window boundary, not per-user offset. This means all users share the same window boundaries.
- **Spam score logic** — If adding new spam signals, ensure the total can still be represented as an integer. The `status` is set to `spam` when `spamScore > 0`.
- **Client hash uses `x-forwarded-for`** — the first IP in the chain is taken; reverse proxy must be configured to forward correctly
- **Token scheme** — If the token format changes (currently `{timestamp}.{hex-signature}`), update both `createContactToken()` and `verifyContactToken()` and ensure backward compatibility
