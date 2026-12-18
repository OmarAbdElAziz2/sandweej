# SANDWEEJ — سندويتش و نص

A full sandwich-shop menu site: hero, offer banner, filterable product grid, sides,
reviews, branches and a working cart with checkout. Arabic, RTL, built around the
reference's yellow / teal / maroon palette.

Live demo: **https://omarabdelaziz2.github.io/sandweej/**

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo@sandweej.com` | `Demo@2026` |
| Admin | `admin@sandweej.com` | `Admin@2026` |

Admin dashboard: `/admin.html` (linked from the footer as "لوحة المشرف").

## How the live demo runs — read this first

The demo link is a **static GitHub Pages deploy**. There is no server behind it.
Every product, category, price, rating, branch, review and promo comes from
`public/js/seed-data.js`, read through the small data layer in `public/js/store.js`.
Cart, checkout, customer accounts, admin edits and messages persist in the browser's
`localStorage`, so a visitor can order, log in and see the order in the admin page.

The Express + Mongoose backend lives in `server/` and is **not** used by the deployed
site. It is the same application with a real database: point the data layer at it and
everything moves to the API without touching the UI.

### Switching the data layer to the live API

`public/index.html` (and `public/admin.html`) set one constant:

```html
<script>window.API_BASE = '';</script>
```

- empty → seeded demo data + `localStorage` (what the demo link does)
- `window.API_BASE = 'https://api.example.com'` → the layer calls
  `https://api.example.com/api/sandweej/...`

If a request fails for any reason the layer falls back to the seeded data, so the
demo never goes blank because an API is asleep.

## Backend (server/)

Node.js + Express + MongoDB (Mongoose). Self-contained router, mounted by a host at
`/api/sandweej`. It never calls `listen` when required and has no top-level side
effects, so it can be mounted inside a bigger service.

```
server/
  router.js        exported Express Router (all routes below)
  index.js         standalone dev server: mounts router + serves public/
  db.js            mongoose connection helper
  seed.js          loads public/js/seed-data.js into MongoDB
  models/          User, Category, Product, Branch, Review, Order, Message
  middleware/      JWT auth (attachUser, requireAuth, requireAdmin)
  routes/          public.js, auth.js, orders.js, admin.js
```

Environment: `MONGODB_URI`, `DB_NAME`, `JWT_SECRET`, `PORT`, `MOUNT_PATH`.

### Routes (mounted at `/api/sandweej`)

| Method | Path | Auth | What it does |
| --- | --- | --- | --- |
| GET | `/health` | – | service ping |
| GET | `/site` | – | settings, categories, branches, reviews, stats |
| GET | `/products?category=&sides=` | – | available products, filterable |
| GET | `/categories` | – | menu categories |
| GET | `/branches` | – | branches |
| GET | `/reviews` | – | approved reviews |
| POST | `/messages` | – | contact message |
| POST | `/orders` | optional | place an order (prices recomputed server-side) |
| GET | `/orders/mine` | user | signed-in customer's orders |
| POST | `/auth/register` | – | create customer |
| POST | `/auth/login` | – | JWT login |
| GET | `/auth/me` | user | current user |
| GET | `/admin/stats` | admin | counters and revenue |
| GET | `/admin/orders?status=` | admin | all orders |
| PATCH | `/admin/orders/:id` | admin | change order status |
| GET | `/admin/products` | admin | full menu |
| PATCH | `/admin/products/:id` | admin | price / availability |
| GET | `/admin/reviews` | admin | all reviews |
| PATCH | `/admin/reviews/:id` | admin | approve / hide |
| GET | `/admin/messages` | admin | inbox |
| PATCH | `/admin/messages/:id` | admin | read flag |

## Run it locally

Static demo (no server):

```bash
cd public && python3 -m http.server 8080     # http://localhost:8080
```

Full stack (MongoDB on localhost):

```bash
npm install
cp .env.example .env          # MONGODB_URI, DB_NAME, JWT_SECRET
npm run seed                  # 16 products, 4 categories, 3 branches, 4 reviews, 2 users
npm start                     # http://localhost:4000  (site + /api/sandweej)
```

Then set `window.API_BASE = 'http://localhost:4000'` in `public/index.html` and
`public/admin.html` to run the UI against the database.

End-to-end check (headless Chrome: renders, buys, logs in, admin sees the order):

```bash
node tools/e2e.js
```

## What is seeded

- **16 products** in 4 categories (سندويتشات، بوكسات، مقبلات، مشروبات) with prices in
  KWD, ratings, review counts, calories, badges.
- **3 branches** (السالمية، الجابرية، حولي) with addresses, phone numbers, hours,
  delivery times.
- **4 reviews** (3 approved, 1 pending so the admin approve action is visible).
- **2 users** — the demo customer and the admin.
- **2 sample orders** and **1 message** so the admin dashboard is populated.
- Promo banner, marquee copy, delivery fee and free-delivery threshold in settings.

## Structure

```
public/            the site (static, no build step)
  index.html       storefront
  admin.html       dashboard (login required)
  js/seed-data.js  canonical dataset (also loaded by server/seed.js)
  js/store.js      data layer: API_BASE or seeded data + localStorage
  js/site.js       storefront behaviour (cart, checkout, auth)
  js/admin.js      dashboard behaviour
  css/             site.css, admin.css
  fonts/           self-hosted Cairo + Rubik (no CDN dependency)
  img/             photography
server/            Express + Mongoose API (see above)
tools/e2e.js       headless browser end-to-end check
```

## Notes

- Photography: Pexels (free to use, no attribution required).
- All asset paths are relative, so the site works from a project subpath
  (`/sandweej/`) as well as from a domain root.
- Prices are stored as numbers and rendered with three decimals (KWD convention).
