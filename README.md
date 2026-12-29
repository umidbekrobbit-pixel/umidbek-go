# UZ GO — Ride-Hailing & Transport Management Platform

A modern, responsive, multilingual ride-hailing web application built for **Uzbekistan** (default city: **Urganch**, plus **Khiva, Tashkent, Samarkand, and Bukhara**).

Runs immediately out-of-the-box in **DEMO MODE** with 12 simulated cars, realistic driver movement, sample rides, in-app chat, and an admin control center — no paid API keys required.

> **Important:** All cars, drivers, rides, and card payments in demo mode are explicitly labeled `DEMO`. No real card payments are processed.

---

## Features

- **Brand & Design**: Original **UZ GO** logo, vibrant yellow (`#FFD600`) primary accent, clean white/dark themes, rounded cards, smooth transitions, loading skeletons, and empty states.
- **3 Languages (`i18n`)**: Full translation across **Uzbek (Latin)**, **Russian**, and **English**, persisted in `localStorage`.
- **Interactive Map**: Powered by **Leaflet + OpenStreetMap** with light/dark tiles, zoom controls, recenter button, geolocation support, animated car markers, pickup/destination pins, route polyline, and auto bounds fit.
- **5 Ride Categories**: Economy, Comfort, Business, XL, and Intercity with custom vector car silhouettes, UZS fare estimates, ETA, and seating capacity.
- **Complete Booking Lifecycle**:
  `searching` → `driver_assigned` → `driver_arriving` → `driver_arrived` → `trip_in_progress` → `completed` / `cancelled`, plus rating & review modal.
- **Driver Dashboard**: Online/offline availability switch (location only visible while online), demo driver registration/switching, incoming request accept/decline with atomic double-accept guard, trip status controls, vehicle info, earnings, and reviews.
- **Messaging & Notifications**: Participant-scoped passenger ↔ assigned driver chat with timestamps, quick messages, unread badge, and real-time order/arrival/completion notifications.
- **Passenger Profile**: Personal info editing & validation, language preference, favorite addresses CRUD, payment preference, notification toggles, order history, and support request form.
- **Admin Dashboard**: KPI overview, live fleet map (online drivers only), revenue-by-category chart, driver approval/suspend controls, user management, editable fare rules, city activation toggles, and support ticket triage.
- **PWA Ready**: Includes `public/manifest.json`, `public/icon.svg`, and `public/sw.js` app-shell caching.
- **Supabase Ready**: Complete PostgreSQL schema with all 12 tables, RBAC enums, Row Level Security (RLS), server-side status transition validation trigger, and atomic `accept_ride` RPC preventing double-acceptance.

---

## Quick Start (Local)

```bash
npm install
npm run dev
```

*(On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd install` and `npm.cmd run dev`.)*

### Other Scripts

```bash
npm run build      # Type-check and create production build in dist/
npm run preview    # Preview the production build locally
npm run test:run   # Run Vitest unit tests (fare, state machine, concurrency, geo, i18n)
```

---

## Switching to Supabase (Optional)

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Run the SQL migration inside your Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
3. Set in `.env.local`:
   ```env
   VITE_APP_MODE=supabase
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. For production routing/geocoding APIs that require private keys, deploy a server-side proxy (e.g., Supabase Edge Function) and set `VITE_ROUTING_PROXY_URL` / `VITE_GEOCODING_PROXY_URL`. Never expose paid API keys in frontend `.env` variables.

---

## Project Structure

```text
src/
  components/   # Logo, CarIcon, StatusBadge, ToastContainer, Skeleton, EmptyState
  context/      # AppContext (demo state, simulation engine, persistence)
  data/         # Uzbekistan cities/landmarks and realistic Urganch demo seeds
  hooks/        # useTranslation
  i18n/         # Full UZ / RU / EN translation dictionary
  layouts/      # Responsive desktop/tablet/mobile AppLayout shell
  maps/         # Leaflet + OpenStreetMap UzGoMap component
  pages/        # HomePage, RidesPage, MessagesPage, ProfilePage, DriverDashboardPage, AdminDashboardPage
  services/     # Supabase client, configurable routing/geocoding, localStorage helpers
  types/        # Shared TypeScript interfaces
  utils/        # Fare engine, haversine/polyline geo math, formatters, ride state machine
  __tests__/    # Vitest unit tests
supabase/
  migrations/
    001_initial_schema.sql
public/
  icon.svg
  manifest.json
  sw.js
```

---

## Demo Walkthrough

- Use the **Passenger / Driver / Admin** switcher in the top header to jump between roles.
- Switch **UZ / RU / EN** in the header to test instant full-app translation.
- Toggle **Dark / Light mode** to inspect both map tile themes and UI styles.
- Switch cities (**Urganch, Khiva, Tashkent, Samarkand, Bukhara**) from the header dropdown.
- In **Passenger Map**, choose pickup/destination (or click a favorite chip), pick a category, choose Cash or Demo Card, click **Order**, watch driver assignment & movement, chat with the driver, advance or complete the trip, and rate your ride.
- In **Driver Dashboard**, switch online/offline, accept or decline open requests, and advance trip statuses.
- In **Admin Dashboard**, approve/suspend drivers, edit fare rules, toggle city status, and resolve support requests.
