# FleetSense — AI Fleet Management SaaS

## What this is
Multi-tenant B2B SaaS for fleet operators. AI-assisted vehicle tracking,
driver management, maintenance, compliance, and billing — all in one dashboard.

## Tech stack
- Next.js 14 (App Router) + TypeScript
- Clerk — auth & multi-tenancy
- Prisma + PostgreSQL — data layer
- Stripe — subscription billing (monthly + annual)
- Leaflet / react-leaflet — live map
- NHTSA API — vehicle recall & decode integration
- Vercel — deployment

## Key routes (`app/(dashboard)/`)
- `/dashboard` — fleet summary, KPIs
- `/vehicles` — list, import CSV, vehicle detail `[id]`
- `/drivers` — driver profiles
- `/alerts` — real-time alerts
- `/maintenance` — service schedules
- `/fuel` — fuel log
- `/dvir` — Driver Vehicle Inspection Reports
- `/compliance` — regulatory status
- `/reports` — export PDF reports
- `/billing` — Stripe checkout + portal
- `/map` — live vehicle map (Leaflet)
- `/settings` — account settings

## API routes (`app/api/`)
- `/vehicles`, `/drivers`, `/alerts`, `/maintenance`, `/fuel`, `/dvir`
- `/compliance`, `/fleet-summary`, `/geofences`, `/recalls`
- `/nhtsa/decode`, `/nhtsa-sync` — NHTSA vehicle data
- `/billing/create-session`, `/billing/portal` — Stripe
- `/webhooks/clerk`, `/webhooks/samsara` — inbound webhooks

## Env vars needed
`DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
`STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_ANNUAL`

## Run
```bash
npm run dev           # localhost:3000
npx prisma studio     # DB GUI
```

## Goal
Production-ready SaaS. Complete billing flow, NHTSA sync, and PDF reports
are the remaining critical paths to launch.
