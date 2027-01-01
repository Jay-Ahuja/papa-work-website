# NY Lumber & Building Supply (remake)

Next.js (App Router), React, TypeScript and Tailwind CSS v4, rebuilt from https://nylumberbs.com, with an inventory
admin panel at `/admin`.

    npm install
    npm run admin:password >> .env.local   # asks for the admin password
    npm run dev

Without any other settings the app runs on its own: products live in an embedded Postgres, and photos and backups in
files, all under `.data/`. Delete that folder to start again with the original 1,987 products.

- `app/` routes: landing, `/shop`, `/product/[sku]`, `/delivery/[region]`, `/admin`, `/api/quote`
- `lib/products.ts` what the shop reads; `lib/admin/` what the admin panel reads and changes
- `lib/db/schema.ts` tables, as append-only migrations
- `data/` the original catalogue and delivery regions, captured from the live site on 2027-01-01. The catalogue is only
  used to fill a new database.
- `app/globals.css` colour, font and breakpoint tokens

## Putting it on Vercel

Deployments are switched off until launch, so work in v0 can't put anything online. Do steps 1 to 3 first, then switch
them on.

1. Import the repository as a Vercel project, or open the one v0 made.
2. Under Storage, connect a **Neon** Postgres database (sets `DATABASE_URL`) and a **private Blob store**, both for
   Production and Preview but not Development. For Neon, also select **Preview** under "Create database branch for
   deployment".
3. Add these environment variables, for Production only:
   - `ADMIN_PASSWORD_HASH`: run `npm run admin:password` and copy the part after the `=`
   - `CRON_SECRET`: a random string of at least 16 letters and numbers, for the nightly backup in `vercel.json`
4. Remove the `git` part from `vercel.json`, and the section "The site is not published yet" from `AGENTS.md`, and push
   to `main`. The build creates the tables and loads the products the first time; later builds leave the data alone.

With that Neon setting, each preview deployment gets its own copy of the database. Without it, previews use the live
database and their builds can change its tables.

To change the password, replace `ADMIN_PASSWORD_HASH` and redeploy. That also logs everyone out.

## Changing it with v0

In [v0](https://v0.app): new chat, **+**, Import from GitHub, this repository. No database or other setup is needed: the
editor's preview runs on a practice copy of the products. v0 saves to its own branch. **Publish** merges that branch into
`main`, which also updates the live site once deployments are on. `AGENTS.md` holds the rules for AI editors.

## Before going live

- Quote requests are saved in the `quotes` table, but nobody is notified and no screen shows them yet.
- Set `NEXT_PUBLIC_GTAG_ID` to enable Google Ads tracking (off by default).

## Tests

    npm test                              # builds, then runs everything below except "live"
    npx playwright test --project=unit
    npx playwright test --project=clone   # public site (port 4010)
    npx playwright test --project=admin   # admin panel (port 4011, throwaway database)
    npx playwright test --project=live    # the public-site tests on the original site; submits are always mocked
    npm run test:parity                   # DOM, computed style and pixel diff against the original site

The public-site specs contain the captured catalogue's counts and prices, so the live project will drift as their stock
changes.
