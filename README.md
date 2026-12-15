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

Animations are on for everyone at first, the switch is in the footer (`?motion=off` works too). Photo sources: `docs/photo-sources.md`.
