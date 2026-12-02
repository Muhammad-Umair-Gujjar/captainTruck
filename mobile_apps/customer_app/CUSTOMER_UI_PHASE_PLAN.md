# Captain Truck — Customer UI redesign phases (Figma → Flutter)

> **Scope:** UI / visual polish only. Keep existing BLoC, repos, routes, and API behavior.  
> **Source:** Figma Make — Captain Truck UI/UX Design (Customer experience)  
> **App:** `mobile_apps/customer_app/`  
> **Glass:** keep `liquid_glass_renderer` where it improves the design (see policy below).  
> **Out of scope:** account / role switcher (separate customer / driver / admin apps already).  
> **Currency:** keep **PKR** in the real app (Figma sample uses ₦ — layout only).

**Process:** implement phase → smoke on device → you approve → next phase.

---

## Design system (from Figma CSS tokens)

Centralize in `lib/core/theme/` so palette swaps are one-file later.

| Token | Hex | Role |
|-------|-----|------|
| `orange` | `#F36F2B` | Primary CTA, logo mark, selected accents |
| `orangeSoft` | `#FFF0E7` | Soft badges, selected route tint |
| `navy` | `#0B1F35` | Dark promo cards, avatars, strong chrome |
| `navy2` | `#142B45` | Secondary dark surfaces |
| `ink` | `#152536` | Primary text |
| `muted` | `#718096` | Secondary text |
| `canvas` | `#F5F6F8` | Scaffold / page background |
| `white` | `#FFFFFF` | Cards, sheets |
| `line` | `#E5E9EE` | Borders / dividers |
| `green` / `greenSoft` | `#168465` / `#E8F6F1` | Success / “on the way” badges |
| `blue` / `blueSoft` | `#3378C5` / `#EAF3FD` | Info badges |
| `red` | `#C84B4B` | Errors / destructive |
| `amber` / `amberSoft` | `#B86C0B` / `#FFF5DF` | Warning / pending |

**Type (Figma):** Manrope + DM Sans → use a single downloadable family in Flutter (prefer **Manrope**; fallback system if offline).  
**Radii:** ~16–24 cards, ~999 / pill CTAs and chips.  
**Shadow:** soft `0 10px 30px` navy-tinted (tokenize as `AppShadows.card`).

### Glass policy (keep effect, don’t fight Figma)

| Use glass | Prefer solid white card |
|-----------|-------------------------|
| Auth panels over gradient / photo | Home list cards, booking rows, profile settings |
| Floating sheets / bars over **maps** | Dense forms (payment fields) |
| Subtle bottom nav blur (optional) | Status badges (use soft solid tokens) |

Hard-coded `Color(0x…)` in feature pages should move onto tokens during each phase.

---

## Figma customer screens (inventory)

| Area | Screens seen |
|------|----------------|
| Onboarding | Welcome, feature slides, Get started / Skip |
| Auth | Sign in, Create account (email / password / Google chrome) |
| Shell | Bottom nav: **Home · Bookings · Chat · Profile** |
| Home | Greeting, promo, pickup→drop card, **Find a truck**, active booking, recent |
| Book flow | Choose route (3 options on map) → Select truck (+ qty) → Trip estimate → Payment (Stripe / cash) → Success |
| Bookings | My bookings + All / Active / Completed filters |
| Chat | Trip chat, AI quick replies, composer |
| Profile | Hero + stats, settings rows (**omit** “Switch account role”) |
| Track | Live tracking chrome (via booking / success → track) |

### Current app vs Figma (gap summary)

| Today | Figma target |
|-------|----------------|
| Hub home with button stack + truck types list | Curated home + bottom nav |
| Amber `#D97706` + cream/indigo/teal gradient | Orange `#F36F2B` + light canvas `#F5F6F8` |
| Glass on most panels | Glass selective; solid cards dominant |
| Push routes for requests / chats / profile | Tab shell + nested navigators (UI structure only) |
| Functional but utilitarian chrome | Marketing-grade cards, badges, map sheets |

---

## Phases

| Phase | Goal | Touch mainly | Exit checklist |
|------:|------|--------------|----------------|
| **CU0** | Design tokens + shared UI primitives | `core/theme/*`, `core/widgets/*`, `GlassPanel` variants | Tokens match table; ThemeData wired; no feature logic change; palette changeable from theme files |
| **CU1** | Auth + onboarding visual match | `login_page`, `register_page`, optional welcome | Matches Figma auth; same AuthBloc; no role switcher |
| **CU2** | App shell + Home | New shell / bottom nav; `home_page` restyle | 4 tabs; Home looks like Figma; existing navigation still reaches same features |
| **CU3** | Book flow UI | `create_dispatch`, `select_routes`, estimate chrome | Map + sheets + truck/estimate layout; same submit/select APIs |
| **CU4** | Bookings list + detail | `my_requests`, `dispatch_detail` | Filters / cards / detail chrome; same data |
| **CU5** | Payment success UI | `payment_page` (+ success state) | Stripe/cash chrome; same payment BLoC |
| **CU6** | Live track UI | `live_track_page` | Map overlays / status chips; same Socket.IO wiring |
| **CU7** | Chat UI | `my_chats_page`, `chat_thread_page` | Thread + quick-reply chips look; same send/list |
| **CU8** | Profile + final polish | `profile_page`, globals | Profile hero/settings; glass audit; no leftover hard-coded palette |

### Rules for every phase

1. **UI only** — no new endpoints, no BLoC contract changes unless required for layout (prefer not).  
2. **No role / account switcher.**  
3. **Reuse tokens** — no new raw hex in feature files.  
4. **Glass** — follow policy; don’t remove the package.  
5. **Approve gate** — stop after each phase for your review.

---

## Suggested start order

1. Approve **CU0** (tokens + primitives) — unlocks clean restyling.  
2. Then **CU1 → CU2** (first visible win: auth + home/shell).  
3. Book flow **CU3–CU5**, then track/chat/profile **CU6–CU8**.

## Status

| Phase | Status |
|------:|--------|
| CU0 | Complete — tokens, ThemeData (Manrope), AppCard / AppButton / AppBadge, GlassVariant |
| CU1 | Complete — welcome, login, register, forgot-password UI; unimplemented taps → coming soon; AuthBloc unchanged |
| CU2 | Complete — CustomerShell bottom nav + Figma Home; Bookings/Chat/Profile tabs; BLoCs unchanged |
| CU3 | Complete — Create dispatch + select routes map/sheet UI + trip estimate chrome; BLoCs unchanged |
| CU4 | Complete — My bookings list + booking detail Figma chrome; BLoCs unchanged |
| CU5 | Complete — Payment method picker + Stripe/cash + success chrome; PaymentBloc unchanged |
| CU6 | Complete — Live track full-map + glass status sheet; LiveTrackBloc / Socket.IO unchanged |
| CU7 | Complete — Chat list + thread UI (bubbles, quick replies, composer); ChatThreadBloc unchanged |
| CU8 | Complete — Profile hero + settings cards; glass audit (solid form); token cleanup (auth/bootstrap) |

## Next action

Smoke CU8 (Profile tab → hero, edit, settings → coming soon, sign out). Customer UI phases **CU0–CU8** done.
