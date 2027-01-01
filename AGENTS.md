# NY Lumber website: how to work here

The person asking is usually not a programmer. They describe what they want in everyday words.

- Make the change they asked for and nothing else. Keep the current look: reuse the existing colours, fonts and components.
- Answer in one or two plain sentences: what changed and where to see it. No code or technical terms.
- If a request could mean two quite different things, ask one short question first.
- Check phone width as well as desktop.

## Where things are

| To change | Edit |
| --- | --- |
| Home page text, category tiles, top products, services, reasons to choose us | `lib/landing.ts` |
| Phone, email, address, opening hours | `lib/site.ts` (used everywhere; don't type them into pages). A new address also needs the map: `MAP_SRC` in `components/landing/Delivery.tsx`, and check `data/regions.json` and the texts for "Richmond Hill" |
| Home page layout | `components/landing/` |
| Shop and product pages | `components/shop/`, `app/shop/`, `app/product/` |
| Delivery area pages | `data/regions.json`, `app/delivery/` |
| Colours, fonts, hero photo | `app/globals.css` (Tailwind v4, no config file, Preflight left out on purpose) |
| Pictures | add to `public/images/` |

## The site is not published yet

Changes are made and looked at in the editor's preview only. Deployments are switched off on purpose (`vercel.json`) and
there is no live database, so a missing or failed deployment is expected. Don't try to fix it, and don't switch
deployments on. If asked to publish, say that the site's owner does that.

## Products

Until the site is published, products, prices and stock are in `data/products.json`, which fills the live database once,
on the first launch. To change one: edit that file (keep each SKU unique), stop the dev server, run
`npm run practice:reset`, and start it again. The preview reads a practice database made from that file.

After launch that file no longer does anything: products are then changed at `/admin` on the live site, not in the code.

## Ask before touching

These protect the live shop. Change them only if the person clearly asks for it, and first say in plain words what could
go wrong:

- `lib/db/`, `scripts/`, `lib/storage.ts`: database and files. Never run SQL against the live database. Migrations in
  `lib/db/schema.ts` are append-only: add a new one, never edit or remove an old one.
- `lib/admin/`, `app/admin/`, `app/api/`: login, saving, backups, quote requests. Never remove a `requireAdmin()` check.
- `vercel.json`, `next.config.ts`, environment variables, and adding, removing or upgrading packages.

## Checking your work

- Run `npm run typecheck`. Don't run `npm run build` or a second server while the dev server is running: both would
  open the same local database. The preview deployment does the full build.
- The tests in `tests/` expect the original wording and numbers. If a requested change makes one wrong, update that test.
- If the dev server log says a cross-origin request was blocked, add the exact hostname it prints to
  `allowedDevOrigins` in `next.config.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
