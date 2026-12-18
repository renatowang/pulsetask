# PulseTask Cloud — Multi-List Calendar, Task Queue & Supabase RBAC

A cloud-synced, multi-page task and deadline web app backed by **Supabase Auth**, **Postgres Row-Level Security (RLS)**, and a Supabase Edge Function (`manage-users`).

## Architecture
- **Supabase Project**: `pulsetask` (`mvkrkfcqfxbmqcdjwbbt`, region `sa-east-1`)
- **Database Tables** (`public`):
  - `access_profiles` — Reusable permission profiles (visibility scope + 9 action rights)
  - `app_users` — Reporting hierarchy linked 1:1 to `auth.users`
  - `task_lists` — Unlimited named Task Lists / Projects
  - `access_profile_list_rights` — Per-Task-List access matrix (`none`, `read`, `write`) enforced in Postgres RLS
  - `tasks` — Tasks scoped to a Task List and Assigned User with urgency 1–5 and deadlines
  - `user_preferences` — Per-user workspace settings
- **Edge Function**: `manage-users` (authenticated Admin/Manager user creation, updates, deletion, and demo reset via server-side `service_role` key).
- **Frontend**: Pure HTML/CSS/JS using only the public Supabase publishable key (`supabase-client.js`), plus an offline-first snapshot cache, coalescing sync outbox, and app-shell Service Worker (`sw.js`).

## Offline Support
- When already signed in, PulseTask caches your workspace snapshot locally and registers `sw.js` for app-shell availability.
- If the internet drops, you can continue creating, editing, escalating urgency, completing, and deleting tasks (plus updating preferences).
- Changes are tagged `Pending Sync`, persist across offline page reloads, and automatically flush to Supabase Postgres when connectivity returns.

## Demo Accounts (Password: `123456`)
- `alex@pulsetask.app` — **Administrator** (All users, Read & Write on all 4 lists)
- `maya@pulsetask.app` — **Team Manager** (Self & subordinates; Read-Only on *Executive & Planning*)
- `liam@pulsetask.app` — **Contributor** (Own tasks only; *Executive & Planning* hidden, *Client Operations* Read-Only, no delete)
- `clara@pulsetask.app` — **Viewer (Read-Only)** (All users, Read-Only across all lists)

## Running Locally
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Then visit `http://localhost:8765/`.
