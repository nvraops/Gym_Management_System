# Gym Management System

Production-ready Gym Management System built with **React + TypeScript + Vite + Tailwind CSS** on a **Supabase (PostgreSQL, Auth, Storage, RLS)** backend. Configured for a single gym branch operating in **INR (`numeric(10,2)`)** and **Indian Standard Time (`Asia/Kolkata`)**, with `admin` and `staff` roles and manual payment recording.

## Repository Structure

- `supabase/migrations/` — Ordered SQL migrations (`schema`, `constraints`, `views`, `functions`, `rls`, `storage`)
- `supabase/seed.sql` — Sample plans (`Monthly`, `Quarterly`, `Yearly`) and 20 fictional members with memberships, payments, and attendance
- `supabase/tests/backend_tests.sql` — Transactional SQL test suite (`BEGIN ... ROLLBACK`)
- `src/app/` — React Router configuration (lazy-loaded routes) and app providers (`AuthProvider`, `ThemeProvider`)
- `src/features/` — Feature modules (`auth`, `dashboard`, `members`, `plans`, `attendance`, `payments`, `reports`, `settings`)
- `src/components/` — Reusable UI primitives (`ui/`) and responsive shell (`layout/AppLayout.tsx`)
- `src/lib/` — Supabase client, IST/INR formatters, CSV export with formula-injection neutralisation, and error mapping
- `src/types/database.ts` — Generated/typed Supabase `Database` definitions

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env` or use any `service_role` / secret key in frontend code):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-or-anon-key>
```

## Backend Setup (Supabase)

1. **Create a Supabase project** in the Supabase Dashboard.
2. **Disable public sign-ups**: Under **Authentication → Providers → Email**, turn **Allow new users to sign up** OFF. Add `http://localhost:5173/reset-password` (and your production URL + `/reset-password`) to **Authentication → URL Configuration → Redirect URLs**.
3. **Apply SQL migrations in order** via Supabase CLI (`npx supabase link --project-ref <ref>` and `npx supabase db push`) or in the **SQL Editor**:
   1. `supabase/migrations/20261204000001_schema.sql`
   2. `supabase/migrations/20261204000002_constraints.sql`
   3. `supabase/migrations/20261204000003_views.sql`
   4. `supabase/migrations/20261204000004_functions.sql`
   5. `supabase/migrations/20261204000005_rls.sql`
   6. `supabase/migrations/20261204000006_storage.sql`
4. **Load seed data (optional)**: Run `supabase/seed.sql` in the SQL Editor.
5. **Run SQL verification tests**: Run `supabase/tests/backend_tests.sql` in the SQL Editor to verify `anon` lockdown, `staff` restrictions, overlap rejection, double check-in rejection, and overpayment rejection.
6. **Create the first admin user**:
   - Invite or create a user under **Authentication → Users**.
   - The `on_auth_user_created` trigger automatically inserts an inactive `staff` profile.
   - Promote and activate the first admin once in the SQL Editor:

```sql
UPDATE public.profiles
SET role = 'admin',
    is_active = true,
    full_name = 'Gym Admin'
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'admin@yourgym.in'
);
```

## Frontend Setup & Scripts

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — Start Vite development server
- `npm run lint` — Run ESLint across TypeScript/React source files
- `npm run typecheck` — Run `tsc --noEmit` strict type checking
- `npm test` — Run Vitest + React Testing Library unit/component tests
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm run preview` — Preview production build locally

## Deployment

1. Build with `npm run build` (outputs static assets to `dist/`).
2. Host `dist/` on Vercel, Netlify, Cloudflare Pages, or Firebase Hosting with SPA fallback rewriting all routes to `/index.html`.
3. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in your hosting provider's build environment variables, and add your deployed `https://<domain>/reset-password` URL to Supabase Auth Redirect URLs.
