# FMCH Frontend (Frontline Maternal Care Hub)

React + Vite + TypeScript frontend for FMCH, built directly from the approved Google Stitch design system (`FMCH - Design System`, project `14886009704078727064`) and integrated with the existing Node.js/Express/MongoDB backend.

## Architecture

- `src/components/layout/` — `AppShell` (responsive AWW/Admin sidebar, topbar, breadcrumbs, profile menu, logout confirmation)
- `src/components/ui/` — `Icon`, `RiskBadge`, `StatusBadge`, `ConfirmDialog`, `ToastProvider`, `StateViews` (`LoadingSkeleton`, `EmptyState`, `ErrorState`, `InfoBanner`)
- `src/features/` — Feature pages:
  - `auth/` — `AuthContext`, `LoginPage`, `UnauthorizedPage`
  - `dashboard/` — `AwwDashboardPage`
  - `mothers/` — `MothersListPage`, `MotherProfilePage`
  - `counselling/` — `CounsellingWorkflowPage` (session creation, dynamic questionnaire, review & confirmation, Gemini AI assessment results, ImageKit upload)
  - `followups/` — `FollowupsPage`
  - `admin/` — `AdminDashboardPage`, `AdminMothersPage`, `AdminSessionsPage`, `AwwManagementPage`, `AwwPerformancePage`
  - `profile/` — `ProfilePage`
- `src/lib/` — `api.ts` (Axios with `withCredentials: true` and 401 handler), `formatters.ts`
- `src/services/` — Centralized API service modules (`auth`, `mothers`, `questions`, `admin`)
- `src/routes/` — `ProtectedRoute` for role-based routing (`aww` vs `admin`)
- `src/types/` — Shared TypeScript interfaces matching backend schemas

## Dependencies

- **Runtime**: `react`, `react-dom`, `react-router-dom`, `axios`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `zod`, `lucide-react`
- **Dev**: `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `postcss`, `autoprefixer`

## Installation & Running

1. Ensure the backend is running (default expected proxy target: `http://localhost:8000`).
2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8000` (override with `VITE_API_TARGET` if the backend runs on a different port).

4. Run TypeScript type-checking and production build:
   ```bash
   npm run typecheck
   npm run build
   ```

## Authentication & Security

- Backend uses an HTTP-only JWT cookie (`token`).
- Axios sends cookies automatically via `withCredentials: true` through the Vite `/api` proxy.
- JWT tokens are never stored in `localStorage` or `sessionStorage`. Only non-sensitive user profile metadata (`_id`, `username`, `email`, `role`) is cached in `sessionStorage` for UI state, and cleared on `401` responses or logout.

## Supported & Unsupported Backend Integrations

### Supported
- `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/mothers/todays-visits`, `GET /api/mothers/:id`
- `POST /api/mothers/sessions`, `PATCH /api/mothers/sessions/:id/complete`, `POST /api/mothers/sessions/:id/upload`
- `GET /api/questions`
- `GET /api/admin/dashboard`, `GET /api/admin/high-risk-mothers`, `GET /api/admin/sessions`, `GET /api/admin/awws`, `GET /api/admin/aww-performance`

### Backend Gaps (Honest UI Scope)
- No `/api/auth/me` endpoint to revalidate cached user metadata on hard refresh (handled via `401` interceptor redirect).
- No general `GET /api/mothers` endpoint for AWWs (AWW Mothers List and Follow-ups pages use `GET /api/mothers/todays-visits` and clearly label the scope).
- No individual mother counselling-history endpoint (Mother Profile notes this limitation).
- No general `GET /api/admin/mothers` endpoint for low/medium-risk mothers (Admin Mothers uses `GET /api/admin/high-risk-mothers` and labels the scope).
- No mother or AWW create/update/delete endpoints (no fake CRUD actions added).
