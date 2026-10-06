# Project conventions

- Keep domain UI and logic under `src/features/<domain>`; Next.js route handlers/pages compose these features and server services.
- Keep database queries in server repositories/services. Public portfolio reads are locale-aware and return feature DTOs; translation joins and published-state filters belong at that boundary.
- Keep browser-only APIs and Babylon imports out of SSR paths; load the interactive 3D scene dynamically from client effects.
- Admin mutations use Next Server Actions, Zod input schemas, `requireAdmin()`, and shared `runAdminAction()`/action-state helpers. Every admin API route independently checks admin authority.
- Media upload is a staged protocol: reserve/presign, client upload, server-side object verification, then ready status. Retain explicit upload states and cleanup behavior.
- Contact endpoint uses schema validation, signed form token, rate limits keyed by a server-side client hash, spam scoring, DB persistence, and deferred optional notification.
- Locale values are the `vi` / `en` union in `src/lib/locales.ts`; content is localized through translation tables.
- Structured logs carry request IDs; request instrumentation and Prometheus metrics live under `src/server`, with runtime initialization in `src/instrumentation.ts`.
- See `mem:core` for source map and invariants; see `mem:task_completion` for required validation.
