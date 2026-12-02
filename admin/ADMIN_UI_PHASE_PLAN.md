# Captain Truck — Admin UI redesign phases

> **Scope:** UI / visual polish only. Keep routes, auth, API clients, Socket.IO, and Leaflet wiring.  
> **App:** `admin/` (React 19 + Vite + Tailwind v4 + React Router)  
> **Brand alignment:** same Captain Truck tokens as customer Figma (`#F36F2B` orange, `#0B1F35` navy, `#F5F6F8` canvas).  
> **Functional baseline:** `ADMIN_PHASE_PLAN.md` **A0–A7 already complete** — this plan does not re-build features.  
> **Currency:** keep **PKR** (cents → display helpers already in `lib/money.ts`).

**Process:** implement phase → smoke in browser → you approve → next phase.

---

## Current UI assessment

| Dimension | Today | Gap |
|-----------|--------|-----|
| Palette | Amber `#d97706`, slate ink, cream/slate body gradients | Not brand-aligned with customer orange/navy |
| Primitives | Only `StatusBadge` + raw Tailwind on every page | No shared Button / Field / Card / Table / EmptyState |
| Shell | Fixed `w-56` sidebar, no mobile drawer | Weak on narrow screens |
| Pages | Repeated mono “Phase A*” eyebrows, copy-pasted tables | Utilitarian ops UI, not polished admin |
| Empty / loading | One-line text in table cells | No dedicated empty / skeleton chrome |
| Maps | Leaflet works; chrome is bare | Map needs Card frame + live status chip polish |

**Verdict:** Ops-complete and coherent; visually engineer-default. Ready for a CU-style gated UI pass.

---

## Design tokens (target — mirror customer)

Centralize in `src/index.css` `@theme` (and optionally `src/styles/tokens.css`).

| Token | Hex | Role |
|-------|-----|------|
| `orange` / `accent` | `#F36F2B` | Primary CTA, active nav accent |
| `orange-deep` | `#C6561F` | Hover / strong accent text |
| `orange-soft` | `#FFF0E7` | Soft selected / badge fills |
| `navy` | `#0B1F35` | Sidebar brand, strong chrome |
| `navy-2` | `#142B45` | Secondary dark |
| `ink` | `#152536` | Primary text |
| `muted` | `#718096` | Secondary text |
| `canvas` / `surface` | `#F5F6F8` | Page background |
| `panel` / `white` | `#FFFFFF` | Cards, tables |
| `line` | `#E5E9EE` | Borders |
| `green` / `green-soft` | `#168465` / `#E8F6F1` | Success |
| `blue` / `blue-soft` | `#3378C5` / `#EAF3FD` | Info / live |
| `red` / `danger` | `#C84B4B` | Destructive / errors |
| `amber` / `amber-soft` | `#B86C0B` / `#FFF5DF` | Pending / warn |

**Type:** keep **DM Sans** (already loaded) or add **Manrope** for headings — pick one system in AU0 and stick to it.  
**Radii:** ~12–16 inputs, ~16–20 cards, pill badges/CTAs.  
**Shadow:** soft navy-tinted card elevation (match customer soft shadow).

---

## Screen inventory

| Area | Route | File |
|------|-------|------|
| Auth | `/login` | `src/pages/LoginPage.tsx` |
| Shell | layout | `src/components/AppShell.tsx` |
| Dashboard | `/` | `src/pages/DashboardPage.tsx` |
| Dispatches | `/dispatches`, `/dispatches/:id` | `DispatchesPage`, `DispatchDetailPage` |
| Trips | `/trips`, `/trips/:id` | `TripsPage`, `TripDetailPage`, `TripMap` |
| Users | `/users`, `/users/:id`, `/users/drivers/new` | `UsersPage`, `UserDetailPage`, `CreateDriverPage` |
| Truck types | `/truck-types`, `/new`, `/:id` | `TruckTypesPage`, `CreateTruckTypePage`, `TruckTypeDetailPage` |
| Commissions | `/commissions`, `/commissions/:id` | `CommissionsPage`, `CommissionDetailPage` |

---

## Phases

| Phase | Goal | Touch mainly | Exit checklist |
|------:|------|--------------|----------------|
| **AU0** | Design tokens + shared UI primitives | `index.css` `@theme`; `src/components/ui/*` (Button, Field, Card, PageHeader, Tabs, DataTable, Pagination, EmptyState, Alert); retarget `StatusBadge` | Tokens match table; primitives usable; no API/auth logic change; hex only in theme |
| **AU1** | Login visual | `LoginPage.tsx` | Brand lockup + orange primary CTA; same AuthContext login |
| **AU2** | App shell | `AppShell.tsx` | Navy/orange active nav; brand header; mobile collapse/drawer; clearer sign-out |
| **AU3** | Dashboard | `DashboardPage.tsx` | KPI cards + shortcuts; compact API health; drop “phase” labels |
| **AU4** | Dispatches | `DispatchesPage`, `DispatchDetailPage` | Shared tabs/table/empty; detail panels; approve/reject/assign forms use Field/Button |
| **AU5** | Trips + live map | `TripsPage`, `TripDetailPage`, `TripMap` | List chrome; live chip; map in Card; same `useTripLive` / Socket.IO |
| **AU6** | Users & drivers | `UsersPage`, `UserDetailPage`, `CreateDriverPage` | Toolbar/filters; form primitives; enable/disable CTAs |
| **AU7** | Truck types | `TruckTypesPage`, `CreateTruckTypePage`, `TruckTypeDetailPage` | Catalog table + rate history panel; create form |
| **AU8** | Commissions + global audit | `CommissionsPage`, `CommissionDetailPage`; sweep leftover amber/slate utilities | Ledger/summary polish; no non-token accent leftovers |

### Rules for every phase

1. **UI only** — no new endpoints; keep existing fetch / auth / realtime contracts.  
2. **Reuse tokens** — no new raw hex in page files after AU0.  
3. **Shared primitives** — prefer `components/ui/*` over one-off Tailwind blocks.  
4. **Approve gate** — stop after each phase for your review.

---

## Suggested start order

1. Approve **AU0** (tokens + primitives) — unlocks clean restyling.  
2. Then **AU1 → AU2** (login + shell — first visible win).  
3. **AU3** dashboard, then feature areas **AU4 → AU8**.

## Status

| Phase | Status |
|------:|--------|
| AU0 | Complete — brand tokens in `@theme`, `components/ui/*` primitives, StatusBadge soft tones |
| AU1 | Complete — Login navy atmosphere + brand lockup + orange CTA; AuthContext unchanged |
| AU2 | Complete — Navy sidebar, orange active nav, CT brand, mobile drawer + Sign out; routes unchanged |
| AU3 | Complete — Dashboard KPIs, compact API health strip, shortcut cards; fetch logic unchanged |
| AU4 | Complete — Dispatches list/detail with Tabs/DataTable/EmptyState + Field/Button forms |
| AU5 | Complete — Trips list/detail + live chip + map Card; TripMap brand colors; useTripLive unchanged |
| AU6 | Complete — Users filters/search/table + detail enable/disable + create driver form |
| AU7–AU8 | Locked until prior phase approved |

## Next action

Smoke AU6 (Users → filter/search → detail → Create driver). Approve **AU7** for truck types.
