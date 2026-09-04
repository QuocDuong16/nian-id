---
type: Domain
title: Admin CMS
description: GitHub OAuth-protected content management system — Server Actions, media upload, and all admin UI components.
---

# Admin CMS

The admin CMS at `/admin` provides authenticated CRUD for all portfolio content. Access is gated by GitHub OAuth + numeric GitHub ID allowlist.

## Authentication

See [Architecture / Authentication](/openwiki/architecture/overview.md#authentication).

All Server Actions and API routes call `requireAdmin()` from `/src/auth.ts`. The login page at `/admin/login` shows an error if OAuth is not configured.

## Server Actions pattern

All mutations use **Server Actions** defined in `/src/app/admin/(protected)/actions.ts`. The pattern:

```mermaid
flowchart LR
    S["Server Action handler"] --> R["requireAdmin()"]
    R --> Z["Zod validation"]
    Z --> T["DB transaction"]
    T --> RV["revalidatePath()"]
    RV --> A["Return AdminActionState"]
```

Key Server Action helpers in `/src/features/admin/action-state.ts`:

| Function | Purpose |
|---|---|
| `actionSuccess(message)` | Return success state |
| `actionFieldError(field, msg)` | Return field-level error |
| `zodActionFailure(error)` | Parse Zod errors into fieldErrors map |
| `runAdminAction(message, mutation)` | Wrapper: catches Zod errors, unique constraint violations (code 23505), and generic failures |

Unique constraint violations are mapped to user-friendly messages via `constraintFields` (e.g., `projects_slug_unique` → "This slug is already in use.").

## Admin pages

| Route | Resource | Key source |
|---|---|---|
| `/admin` | Dashboard with metric cards, quick actions grid, publishing flow reminder | `page.tsx` |
| `/admin/profile` | Profile + About editor | `profile/page.tsx` |
| `/admin/projects` | Project list with filters | `projects/page.tsx` |
| `/admin/projects/new` | Create project | `projects/new/page.tsx` |
| `/admin/projects/[id]` | Edit project + sections + capabilities | `projects/[id]/page.tsx` |
| `/admin/socials` | Social links CRUD | `socials/page.tsx` |
| `/admin/capabilities` | Skills/technologies CRUD | `capabilities/page.tsx` |
| `/admin/tracks` | Audio tracks CRUD | `tracks/page.tsx` |
| `/admin/messages` | Contact inbox with status management | `messages/page.tsx` |
| `/admin/media` | Media library with upload | `media/page.tsx` |

## Media upload flow

The upload system in `/src/app/api/admin/media/uploads/route.ts` implements a three-stage protocol:

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant DB as PostgreSQL
    participant S3 as S3 Storage

    B->>N: POST /api/admin/media/uploads (metadata)
    N->>DB: Insert media_asset (status=pending)
    N->>S3: Generate presigned PUT URL
    N-->>B: { assetId, uploadUrl }

    B->>S3: PUT file to presigned URL (direct upload)
    S3-->>B: 200 OK

    B->>N: PATCH /api/admin/media/uploads (assetId)
    N->>S3: HEAD object (verify size)
    N->>B: fileTypeFromBuffer (magic bytes)
    alt Valid
        N->>DB: Update status=ready, set publicUrl
        N-->>B: { ok: true }
    else Invalid
        N->>S3: Delete object
        N->>DB: Update status=deleted
        N-->>B: Error (422)
    end
```

Allowed MIME types: JPEG, PNG, WebP, AVIF, GIF (≤12 MB) and MP3, MP4, OGG, WAV (≤35 MB). SVG is explicitly blocked.

The frontend uploader (`/src/features/admin/media-uploader.tsx`) uses XHR for progress tracking and manages the full state machine (idle → reserving → uploading → verifying → ready/error).

## Admin UI components

All in `/src/features/admin/`:

| Component | Purpose |
|---|---|
| `admin-shell.tsx` | Shell with navigation, dirty-form tracking, unsaved-changes confirmation |
| `admin-navigation.tsx` | Sidebar navigation with active route highlighting |
| `action-form.tsx` | Form wrapper with dirty detection, sticky save bar, submit button |
| `form-fields.tsx` | Reusable field components (TextField, TextArea, Select, Checkbox, NumberField) |
| `media-uploader.tsx` | Upload component with progress tracking |
| `project-fields.tsx` | Project-specific locale field groups |
| `list-filters.tsx` | Filter bar + pagination for list pages |
| `confirm-dialog.tsx` | Confirmation modal with accessibility |
| `message-status-form.tsx` | Inline status change for contact messages |
| `ui.tsx` | Shared UI atoms (PageHeader, FormSection, StatusBadge, CountLabel, etc.) |
| `icons.tsx` | SVG icon set |
| `copy-button.tsx` | Copy-to-clipboard utility |

## Dirty form tracking

The `AdminShell` tracks dirty forms via a `Set<string>` of form IDs. It:

1. Intercepts navigation clicks to check for unsaved changes
2. Shows a confirmation dialog before discarding
3. Registers a `beforeunload` handler
4. Provides a context (`AdminDirtyContext`) for forms to register themselves

## Change guidance

- Adding a new content type: create the Drizzle schema table, add Server Actions in `actions.ts`, create an admin page route, add navigation link in `admin-navigation.tsx`, and add locale field helpers if needed.
- Always call `requireAdmin()` at the start of every new Server Action.
- After mutations, call `refreshPublic()` (revalidates `/vi`, `/en`, `/sitemap.xml`) and the relevant admin path.
