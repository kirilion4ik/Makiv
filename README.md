# Маків цвіт

Portfolio piece: a flower shop. The shop, its address, bouquets and prices are made up.

Live: https://makiv-flowers.kirilion4ik0608.workers.dev

Vue 3, GSAP, Cloudflare Worker, D1. Ukrainian and English.

- Catalogue with a colour filter, bouquet pages, cart, checkout with a delivery window or pickup, payment on receipt.
- Stock and the eight orders per window are guarded in the database, so two buyers cannot take the last bouquet.
- The customer follows and cancels the order by a private link. `/uk/admin` changes orders, prices and stock.

## Run

```
npm install
cp .dev.vars.example .dev.vars
npm run dev:api
npm run dev:web      # http://localhost:5182
npm test
```

`npm run deploy` builds and publishes; the first one creates the database. Then set the password: `npx wrangler secret put ADMIN_PASSWORD`.

`npm run pages` saves every page as HTML after a build (the visitor, search and link previews get the right page at once) and writes the sitemap. It needs the `portfolio` folder next to this one, with its packages installed, and Chrome. `public/og-uk.jpg` and `og-en.jpg` are the covers for shared links.

Motion follows the system setting; the visitor can switch it on the first screen or in the footer (`?motion=on` and `?motion=off` work too). Photo sources: `docs/photo-sources.md`.
