# Admin CMS

## Overview

The admin CMS is a server-rendered, Server Action-powered content management system. It covers:

- Profile & About page editor
- Projects (list, create, edit)
- Skills & Technologies
- Social Links
- Music Tracks
- Media Library
- Contact Inbox

## Authentication

### GitHub OAuth Allowlist

Authentication uses **NextAuth 5** with a **GitHub OAuth** provider and numeric GitHub ID allowlist:

- `/src/auth.ts` — NextAuth config with `signIn` callback that checks `adminGithubIds()`
- `ADMIN_GITHUB_IDS` env var — comma-separated list of numeric GitHub user IDs
- JWT session strategy with 8-hour max age
- Session is checked on every protected layout and every Server Action

### requireAdmin()

```typescript
// src/auth.ts
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
```

Call this at the top of every Server Action to ensure authorization.

### Login Page

`/admin/login` — Minimal server-rendered page that:
- Checks if OAuth is configured
- Shows a "Continue with GitHub" button (Server Action calling `signIn("github")`)
- Shows error messages from OAuth callback (`?error=`)
- Redirects authenticated users to `/admin`

## Route Structure

```
/admin/login                          ← Login page (no layout)
/admin/(protected)/layout.tsx         ← Protected layout (session check + AdminShell)
/admin/(protected)/page.tsx           ← Dashboard
/admin/(protected)/profile/           ← Profile + About editor
/admin/(protected)/projects/          ← Project list
/admin/(protected)/projects/new/      ← Create project
/admin/(protected)/projects/[id]/     ← Edit project
/admin/(protected)/capabilities/      ← Skills & technologies
/admin/(protected)/socials/           ← Social links
/admin/(protected)/tracks/            ← Music tracks
/admin/(protected)/media/             ← Media library
/admin/(protected)/messages/          ← Contact inbox
```

## Server Actions

All data mutations are **Server Actions** defined in `src/app/admin/(protected)/actions.ts`. They follow a consistent pattern:

1. Call `requireAdmin()` at the top
2. Parse and validate form data with Zod
3. Execute the database mutation
4. Call `revalidatePath()` to refresh relevant pages
5. Return an `AdminActionState` object

### AdminActionState Pattern

```typescript
type AdminActionState = {
  success: boolean | null;   // null = initial, true/false = result
  message: string | null;     // Success message
  fieldErrors: Record<string, string[]>;  // Per-field validation errors
  formError: string | null;   // General form error
};
```

The `runAdminAction()` wrapper in `src/features/admin/action-state.ts`:
- Catches Zod validation errors → `zodActionFailure()` → field-level errors
- Catches PostgreSQL unique constraint violations → user-friendly messages
- Catches generic errors → generic error message
- Logs errors to console

## UI Components

### Admin Shell (`admin-shell.tsx`)

The shell provides:
- Consistent layout with sidebar navigation
- Mobile-responsive nav (slide-out drawer)
- User label + sign-out button
- Page title via `adminPageLabel()`

### Form System

- Fields are defined in `src/features/admin/form-fields.tsx` (reusable TextField, TextareaField, SelectField, etc.)
- Forms use `useActionState` React hook for Server Action submission
- `action-form.tsx` provides `SubmitButton` with loading state
- `action-state.ts` provides the state type and error helpers

### Media Uploader (`media-uploader.tsx`)

A client component for uploading media:
1. POST to `/api/admin/media/uploads` with file metadata → receive a presigned S3 URL
2. PUT the file to the presigned URL
3. PATCH `/api/admin/media/uploads` to mark asset as `ready` (triggers HEAD + magic byte verification)

Allowed types: JPEG, PNG, WebP, AVIF, GIF (≤12 MB) and MP3, MP4/AAC, OGG, WAV (≤35 MB). SVG is explicitly blocked.

### List Filters (`list-filters.tsx`, `filters.ts`)

Reusable filtering system for admin list pages:
- Search input (query parameter)
- Status/choice dropdowns
- URL-based state (search params)

## Media Upload Flow

```
1. Admin selects file → Client calls POST /api/admin/media/uploads
   → Validates auth, MIME type, size
   → Inserts media_assets row (status: "pending")
   → Returns { assetId, uploadUrl, headers }

2. Client PUTs file to uploadUrl

3. Client calls PATCH /api/admin/media/uploads { assetId }
   → Verifies auth
   → HEAD object from S3 (checks size, etag)
   → Fetches first bytes → file-type detection (magic bytes)
   → Checks compatibility with declared MIME type
   → Updates media_assets status → "ready", stores publicUrl + metadata
```

## Dashboard

The admin dashboard at `/admin` shows:
- Total project count
- New (unread) message count
- Ready media asset count
- Publishing flow reminder card

## Important Considerations for Changes

- **Every Server Action must call `requireAdmin()`** — missing this check is a security vulnerability
- **Revalidation** — After mutations, call `revalidatePath()` for both `/vi` and `/en` (and `/sitemap.xml`) to refresh the public site
- **Form state** — Always use `runAdminAction()` wrapper for consistent error handling
- **Media verification** — The PATCH handler verifies magic bytes AND declared MIME type compatibility. Tests for new media types must be added to both the allowed types map and the compatibility check.
- **Admin CSS** is in `/src/app/admin/admin.css` — keep admin styling separate from the public `globals.css`
