# Merrinow: 365 Days, the 2027 birthday challenge

Next.js 16, TypeScript, Supabase (Postgres, Auth). One year, one page per birthday.

## Run it on your computer

No Supabase account needed. Two terminals:

    npm install
    npm run dev:backend     # local stand-in for Supabase, in memory, clock set to 10 March 2027
    npm run dev             # http://localhost:3000

Demo accounts: `demo_mia`, `demo_kabir`, `demo_zoya`, `demo_leo`, `demo_ana`, `demo_admin`. Password: `birthday2027`.
`LOAD=20000 npm run dev:backend` adds that many test profiles. The stand-in and its keys are for local use only.

## Environment variables

All are server-side. Copy `.env.example` to `.env.local`.

| Name | What it is |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | From the Supabase project's API settings |
| `SUPABASE_SECRET_KEY` | Full database access. Never put it in the browser or in git |
| `APP_SECRET` | 32+ random bytes. Changing it resets spam history |
| `SITE_URL` | Public address, used in share links |
| `DATA_CACHE_SECONDS` | How long public lists are cached. Default 30 |
| `OPERATOR_NAME`, `OPERATOR_EMAIL`, `OPERATOR_ADDRESS` | Shown on legal and contact pages. The email defaults to nexlytestudio@gmail.com; the name defaults to Etriq |
| `LEGAL_REVIEWED` | Set to 1 after a lawyer has read the policies. Until then they are marked as drafts |
| `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` | From Cashfree, Payment Gateway > Developers > API Keys. Without them no gift is on sale |
| `CASHFREE_ENV` | `sandbox` (default) or `production`. Sandbox keys only sell on localhost |
| `OPERATOR_PHONE` | Shown on the contact and About pages, which Cashfree requires |

`.env.development.local` points `npm run dev` at the local stand-in and wins over `.env.local`. Remove it to develop against a hosted project.

## Deploy

The hosted project is already set up (steps 1 and 2, done 31 December 2026). From now on, change its database with a **new** migration file; the existing ones have been applied and must not be edited.

1. Apply `supabase/migrations` (`supabase db push --remote=<ref>`). Run `supabase db advisors --remote=<ref>` afterwards.
2. Apply `supabase/config.toml` (`supabase config push --remote=<ref>`): public sign-ups off, passwords of 10 or more, and higher login limits, because every login comes from the website's own address.
3. Set the variables above on your host. Run `npm run build`, then `npm start`, or deploy to a Next.js host.
4. Register your own account, then `node --env-file=.env.local scripts/grant-admin.mjs <username>`. `--revoke` undoes it.
5. Register, log in, and check the page on the live site before announcing it.

## Rules worth knowing

- **Time.** A birthday runs midnight to midnight in that person's own time zone. The zone is read from their browser at sign-up and locked with the date, so nobody can reopen their day. The database decides, not the visitor's clock. "Today" on public pages is the visitor's own date. Admin reports use UTC.
- **29 February** is celebrated on 28 February.
- **The homepage lanterns** are the first 10 people who registered for the visitor's date, in joining order, among those who turned on public discovery. The small far-off ones follow the day's count, up to 500.
- **Login** is username and password. Supabase needs an email internally, so each account gets a random `@id.merrinow.invalid` address that is never shown. There is no recovery.
- **Postal addresses are not stored.** Approved senders are contacted outside the site.
- **Under 18:** no Instagram promotion and no physical gift requests. Minimum age is 13 by default (admin settings).
- **Instagram** is a reviewed export. Nothing is posted automatically.
- **Retention:** collections stay until the owner deletes them or the account.

## 3D

The homepage loads no 3D engine until someone presses Play on a gift. The third section (`DayDemo.tsx`: pull the cord, hold to blow) uses photographs of 3D models from `node scripts/lamp.mjs`, a simulated bead chain in `PullLamp.tsx` and the live `Flame.tsx`. The fourth (`Ways.tsx`) stacks photographs from `node scripts/ways.mjs`. The wish back section (`LightBack.tsx`) moves photographs from `node scripts/candles.mjs`. The shelf of upcoming days (`Shelf.tsx`) reuses the candle photographs and shows only a date and a number. The balloons, that cake and the gifts are renders of real 3D models, the near lanterns are pictures, and the far lanterns are two WebGL draw calls (`FarLanterns.tsx`). Birthday pages and gift reveals use live 3D through `Stage.tsx`, which stops drawing off screen.
`YearCake.tsx`, `CakePicture.tsx` and the coloured pictures in `public/cake` are from the former homepage cake; only `public/cake/0.webp` and `flame.webp` are still shown.
Lanterns are painted by `node scripts/lanterns.mjs`. `scripts/perf.mjs` measures smoothness and `scripts/load.mjs 200` measures many visitors at once.
Balloons are pictures made by `node scripts/balloons.mjs`; gift thumbnails by `node scripts/thumbs.mjs [scene]` (delete `.next/dev/cache/images` afterwards).

## Gift rarity

| Level | Rule |
|---|---|
| Everyday | No limit |
| Rare | Numbered; can be given to the same person many times |
| Legendary | As rare, with a fixed number for the year |
| One day only | As rare, and only for people whose birthday is `drop_date`. Hidden until that day begins somewhere on Earth |

The database enforces all of it when a paid order is delivered: numbers are handed out under a row lock, never reused, and cannot exceed `edition_size`. Gifts cannot be resold, transferred or turned into money. Admins create and edit prices, levels, editions, dates, finishes and engraving at `/admin/gifts`. A new look needs a new scene in `src/components/three` (`treasures.tsx` holds the collectibles, `realistic.tsx` the everyday ones).

**Year-end surprise.** 50 people, ranked by how many different senders sent them anything, paid or free (`private.collections`). Members see their own number, and only admins see the ranking, at `/admin/collections`, where up to 50 can be chosen from 12:00 UTC on 1 January 2028. Each one sees the message when they log in. The public rules are at `/year-end`.

## Payments

Every gift is paid through Cashfree. The order of events: the database checks the gift and holds a limited one for 12 minutes (`create_gift_order`), the server opens a Cashfree order whose id is our reference, the buyer pays in Cashfree's window, and the gift is delivered by `settle_gift_order` only after the server has asked Cashfree whether that order is paid. That happens when the window closes, when someone lands on `/gift-sent`, and when Cashfree calls `/api/cashfree`. The webhook is signed with the secret key and is only a nudge; its contents are never trusted. Repeats are harmless. If delivery fails, nothing retries: the order waits at `/admin/orders`, buyers report it at `/gift-help`, and an admin delivers it within 48 hours. Cashfree requires a phone number; it is passed on and never stored.

To switch it on:
1. Put test keys in `.env.local`, turn on "Digital gifts are on sale" in admin settings and buy a gift on someone's birthday. UPI `testsuccess@gocash` pays and `testfailure@gocash` fails.
   `node --env-file=.env.local scripts/cashfree-sandbox.mjs` does this by itself on the local preview: paid, failed, closed, and paid with the tab lost.
2. Host the site, have Cashfree activate the account, and have the domain approved under Developers > Whitelisting.
3. On the host set the live keys, `CASHFREE_ENV=production` and an https `SITE_URL`. Each order tells Cashfree where to call back. Buy one gift with real money before announcing it.

Local preview and tests use a stand-in (`CASHFREE_LOCAL`), which is honoured only on `127.0.0.1`. Never set it on a host.

**Share pictures.** `/u/<name>/card` is the link preview and `/u/<name>/story?look=night|party|letter` the Instagram story. Words are set on the photographs in `assets/share`, which `scripts/share-art.mjs` repaints; restart the server afterwards.

**First Light** is the 1 January item. It is switched off on the hosted project until it has a new date: set the date and tick Active under Gifts, and it releases itself at local midnight. Preview it with `DAY=2027-01-01 npm run dev:backend`.

## Checks

    npm test                    # database rules, privacy, time zones, speed with 30,000 people
    npm run typecheck && npm run lint
    npm run build && npm run test:e2e
    node scripts/perf.mjs       # frame rates (after a build)
    node scripts/dates.mjs out  # homepage on key dates (after a build; the folder must exist)

## Before launch

Legal pages are drafts. They need Etriq's full legal name and address, a legal review, and a decision on parental consent for minors (India's DPDP Act and wherever else you promote it).
