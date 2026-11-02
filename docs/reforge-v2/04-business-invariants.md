# Phase C — Business invariant contracts

Scope: workflows whose UI or IA changes in this branch. Backend domain logic is unchanged. Each invariant has a test that
fails if the invariant is broken.

## 1. Project selection and dossier (home)

1. **Source of truth:** `getPortfolio(locale)` returns published projects with a `bodyKey` mapping; the selected project
   is resolved from `payload.projects` by the selected `bodyKey`. The dossier never composes data from a different
   project.
2. **Input semantics:** selecting a ledger row or a planet sets `selectedBody`; selecting a body without a mapped project
   shows a notice and no dossier. Closing clears both the selection and the camera focus.
3. **Output semantics:** the dossier displays exactly the selected project's title, description, tags, highlight, facts,
   and links; its body-color mark matches `bodyKey`.
4. **Snapshot:** the dossier reads from the render payload; no mutable form state is involved. Opening contact from the
   dossier passes that project's `id` and `title` and must not change the dossier.
5. **Filters/aggregation:** not applicable; the ledger shows all published projects with a body mapping, in repository
   order.
6. **Time:** the scene's simulated epoch is UTC and is labelled `UTC`; the timeline's Kepler/approximate label appears
   when the epoch leaves the ephemeris window.
7. **Concurrency:** scene initialization is idempotent; a late controller callback after unmount is disposed
   (`babylon-canvas.tsx`).
8. **Cache:** the payload is a server read (`force-dynamic`); no client cache key is introduced.
9. **Compatibility/security:** no API or schema change. The selected project is public data only.
10. **Regression test:** Playwright selects the first ledger row in `vi`, asserts the dossier title equals that row's
    title and the case-study link points to its slug; then selects a second row and asserts the dossier changes. A test
    that only checks "a panel is visible" does not satisfy this.

## 2. Contact submission

1. **Source of truth:** `POST /api/contact` persists a `contactMessages` row; the server response is the only signal of
   acceptance.
2. **Input semantics:** Zod validation (locale, name 2–80, email, message 10–2000, optional project UUID, honeypot,
   token). The UI must send the same signed `formToken` it received with the page.
3. **Output semantics:** `sending` → disabled submit and `aria-busy`; `sent` only when `response.ok`; `error` for any
   non-2xx or network failure. "Sent" means the message was accepted by the server, not that Telegram delivered it.
4. **Snapshot:** on success the project prefill and the chosen project are not reused for a different project. On error
   the user's input remains; the message is not silently cleared.
5. **Filters:** none.
6. **Time:** rate limits use the server clock and 15-minute/24-hour windows; the UI does not compute them.
7. **Transactionality/idempotency:** the client generates a UUID idempotency key for each distinct submission payload,
   keeps it across retries after a failure, and starts a new key if the user edits the fields or after success. The server
   stores the key on the message (nullable, unique) and:
   - returns `201` for the same key with the same normalized payload without inserting a second row, consuming another
     rate-limit slot, or sending another notification;
   - returns `409 idempotency_conflict` for the same key with a different payload;
   - keeps the existing behaviour for requests without a key, so the API stays backward compatible.
     The UI still disables duplicate submission while in flight; a retry after an error is an explicit user action.
8. **Cache:** no cache. The token is single-page-load scoped.
9. **Compatibility/security:** same-origin check, signed token, honeypot, hashed client, spam score, no raw IP storage.
   The UI must not log or expose the token.
10. **Regression tests:** (a) browser test with the real backend submits a unique message and asserts success plus a DB
    row; (b) a captured request body replayed with the same idempotency key returns 201 and leaves exactly one row;
    (c) replaying the key with a different message returns 409 and leaves one row; (d) an intercepted 500/429 asserts the
    error state and that the typed message remains; (e) Escape closes the sheet and returns focus to the opener; (f) two
    synchronous submits send only one request.
11. **Nested sheets:** opening contact from the mobile dossier suspends the dossier’s focus trap and Escape handling;
    only the top sheet traps focus and handles Escape; the scroll lock is reference-counted; the dossier stays open and
    focus returns to its “Trao đổi về dự án” action when contact closes.

## 3. Case study

1. **Source of truth:** `getPublishedProject(locale, slug)` filters to `status = published`; a missing/unpublished slug
   returns 404.
2. **Input:** `locale` must be `vi|en`; `slug` is the route parameter.
3. **Output:** title, description, tags, role, year, focus, status, highlight, sections, captions, and media render from
   the same project; the project body color is used only as an identity mark.
4. **Snapshot:** the page is server-rendered from one repository read; no mutable state.
5. **Scope:** only published projects appear in prev/next navigation, in repository sort order; the first project's
   previous link wraps to the last and vice versa, or is omitted if there is only one project. The chosen behaviour is
   labelled in the UI.
6. **Time:** year is data, not computed.
7. **Concurrency:** none.
8. **Cache:** `force-dynamic`; no client cache.
9. **Security:** Markdown renders with `skipHtml`; `next/image` gets `alt` from the caption; external media URLs come from
   the CMS.
10. **Regression test:** Playwright opens a seeded project, asserts facts/tags/highlight and the first section title,
    follows prev/next, and opens the contact sheet prefilled with that project's title.

## 4. Locale and routing

1. **Source of truth:** `Locale` is the `vi|en` union; the public payload is read for the exact locale.
2. **Input:** `/` resolves the cookie then `Accept-Language`, falling back to `vi`.
3. **Output:** every visible string in the new UI comes from the locale copy map or the localized payload; no Vietnamese
   literal leaks into `en` (or vice versa).
4. **Snapshot:** the locale switch links to the same route in the other locale; it must not drop the case-study slug.
5. **Scope:** canonical and `hreflang` alternates remain.
6. **Time:** date formatting uses the locale (`vi-VN`/`en-GB`) and UTC in the timeline.
7. **Concurrency:** none.
8. **Cache:** `force-dynamic`; no client locale cache.
9. **Compatibility:** no route change.
10. **Regression test:** switch locale on home and on a case study; assert URL, h1, and a project count/ledger label in
    the target locale.

## 5. Scene status and fallback

1. **Source of truth:** `payload.ephemeris.status` is `live` only when a fresh succeeded run yields samples; otherwise
   `approximate`.
2. **Input:** timeline open/playing/speed/epoch is client state.
3. **Output:** live copy names JPL Horizons and the presentation scale; approximate copy says approximate; timeline mode
   says Kepler approximate when outside the window. Never imply scientific scale accuracy or IAU orientation.
4. **Snapshot:** the initial epoch and samples come from the server payload.
5. **Scope:** no aggregation.
6. **Time:** timeline bounds are the current UTC year; the date label is UTC.
7. **Concurrency:** controller updates are guarded by the canvas lifecycle.
8. **Cache:** none.
9. **Compatibility:** no change.
10. **Regression test:** with WebGL disabled (browser flag or forced `onError`), the page still renders the h1, ledger,
    dossier, and a notice; no full-screen block. With seed data (no ephemeris run), the label reads approximate.

## 6. Admin presentation

1. **Source of truth:** unchanged server queries and actions.
2. **Input:** unchanged Zod schemas and form field names; no field is dropped or renamed.
3. **Output:** unchanged action states and feedback; status labels keep their meaning.
4. **Snapshot:** dirty-form tracking and unsaved-navigation confirmation unchanged.
5. **Scope:** counts, filters, and pagination unchanged.
6. **Time:** unchanged.
7. **Concurrency:** unchanged.
8. **Cache:** unchanged revalidation.
9. **Security:** `requireAdmin()` remains on every action and API route; no auth change.
10. **Regression checks:** every admin page renders with the new shell (auth-blocked browser check); a diff audit confirms
    no server action, schema, repository, or auth file changed.

## 7. Responsive and accessibility (cross-cutting)

- 320/360/390/430/768/1024/1280/1440 widths: no horizontal overflow, no clipped identity, no hidden critical action.
- Touch/hit areas: primary actions, ledger rows, console controls, view switch, transport, sheet close, locale/social
  links, and form fields ≥44×44 where the control is the main target. Native range inputs are excluded from the 44px
  bounding-box assertion but keep their full-width track and labelled name.
- Keyboard: skip link, visible `:focus-visible`, dialogs trap Tab and restore the original opener, Escape closes,
  shortcuts are ignored while a dialog is open (including the mobile dossier). The skip link targets a focusable main after
  the navigation; the scene canvas is removed from the tab order (`tabIndex=-1`).
- Contrast: body and metadata ≥4.5:1 on their surface; status text uses pale tint + dark/lifted text pairs.
- Reduced motion: no entrance animation; transitions removed or shortened; content remains visible. The 3D scene freezes
  ambient positions, rotations, rings, clouds, and galaxy drift; camera drag and a user-started timeline remain available.
- Language and error pages: admin documents declare `lang="en"` and use English copy and skip link; public documents track
  the active locale through client navigation (document `lang` and skip link), and the public/admin not-found pages follow
  the requested locale or admin context.
- Live regions: contact status, scene fallback, and dossier announcement are polite.
- Manual screen-reader verification is not available in this environment and will be recorded as such.
