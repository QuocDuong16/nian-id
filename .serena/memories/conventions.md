# Project conventions

- Keep domain UI and logic under `src/features/<domain>`; Next.js route handlers/pages compose these features and server services.
- Keep database queries in server repositories/services. Public portfolio reads are locale-aware and return feature DTOs; translation joins and published-state filters belong at that boundary.
- Keep browser-only APIs and Babylon imports out of SSR paths; load the interactive 3D scene dynamically from client effects.
- Public modal/sheet behaviour goes through `src/features/portfolio/use-dialog.ts` (focus trap, Escape, reference-counted scroll lock, focus restore); do not hand-roll ad-hoc modal focus handling. When one sheet opens another, suspend the lower sheet's trap with `restoreFocus: false`; only the top sheet handles Escape.
- Public visual language is Night Atlas: true black, flat surfaces, no glass/gradients/shadows at rest, Lora display for names/headlines and Be Vietnam Pro for UI/body/admin, sentence case (no uppercase tracked labels). Project body colours are data marks only.
- Scene labels are priority-ordered by mapped project bodies, centered, collision-culled and clipped at the plate edge; pass `priorityBodies` from the payload and keep the camera framing derived from the plate aspect. Cache label sizes after `document.fonts.ready`. The canvas is not in the tab order; the skip link targets a focusable main after nav. Under `prefers-reduced-motion` the ambient scene freezes; user camera/timeline motion remains. Admin documents use `lang="en"`; the not-found page is locale-aware.
- Admin mutations use Next Server Actions, Zod input schemas, `requireAdmin()`, and shared `runAdminAction()`/action-state helpers. Every admin API route independently checks admin authority.
- Media upload is a staged protocol: reserve/presign, client upload, server-side object verification, then ready status. Retain explicit upload states and cleanup behavior.
- Contact endpoint uses schema validation, signed form token, rate limits keyed by a server-side client hash, spam scoring, DB persistence, and deferred optional notification. The client must not show success before a 2xx and must keep input on failure.
- Locale values are the `vi` / `en` union in `src/lib/locales.ts`; content is localized through translation tables.
- E2E uses `E2E_BASE_URL` (default `http://localhost:3000`) and `E2E_DATABASE_URL` for the real contact persistence assertion; use `localhost`, not `127.0.0.1`, because Next dev rejects the HMR WebSocket from the latter and hydration stalls.
- Structured logs carry request IDs; request instrumentation and Prometheus metrics live under `src/server`, with runtime initialization in `src/instrumentation.ts`.
- See `mem:core` for source map and invariants; see `mem:task_completion` for required validation.
