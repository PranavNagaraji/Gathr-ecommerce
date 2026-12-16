# <img src="https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/shopping-cart.svg" width="32" height="32" valign="middle" /> Gathr E-Commerce Platform

> **A hyper-local marketplace platform** connecting customers with merchants and shopkeepers in their immediate vicinity.

# Gathr

[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express)](https://expressjs.com)
[![Supabase](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Redis](https://img.shields.io/badge/Redis-JSON%20%26%20Search-FF4438?style=flat-square&logo=redis&logoColor=white)](https://redis.io)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF?style=flat-square&logo=clerk&logoColor=white)](https://clerk.com)
[![Google Gemini](https://img.shields.io/badge/AI-Google_Gemini-8E75B2?style=flat-square&logo=google)](https://aistudio.google.com)
[![Socket.io](https://img.shields.io/badge/Real--Time-Socket.io-010101?style=flat-square&logo=socket.io)](https://socket.io)
[![OpenStreetMap](https://img.shields.io/badge/Maps-Leaflet%20%26%20OSM-7EBC6F?style=flat-square&logo=openstreetmap)](https://openstreetmap.org)

[![Tests](https://img.shields.io/badge/tests-51%20passing-2E7D32?style=flat-square&logo=pytest&logoColor=white)](docs/TESTING.md)
[![Playwright](https://img.shields.io/badge/E2E-Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)](docs/TESTING.md#3-browser-end-to-end-tests--testse2etest_public_pagespy-18-tests)
[![Lighthouse accessibility](https://img.shields.io/badge/Lighthouse%20a11y-100-2E7D32?style=flat-square&logo=lighthouse&logoColor=white)](docs/TESTING.md#4-lighthouse-audits--testslighthouserun_lighthousepy)
[![Lighthouse SEO](https://img.shields.io/badge/Lighthouse%20SEO-100-2E7D32?style=flat-square&logo=lighthouse&logoColor=white)](docs/TESTING.md#4-lighthouse-audits--testslighthouserun_lighthousepy)

<br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.jpg">
  <img src="docs/screenshots/home-light.jpg" width="860" alt="Gathr landing page">
</picture>

</div>

---

## Overview

Gathr helps local businesses sell to people nearby. Customers find shops within a short radius, order, pay and track the rider live. Merchants list products in seconds with AI and barcode scanning. Carriers pick up nearby deliveries. Admins handle moderation and complaints.

It is a full-stack app with **four roles** (customer, merchant, carrier and admin). Its main parts are:

- location-based discovery
- **Redis**-powered search and chat history
- **Razorpay** payments
- real-time tracking over **Socket.IO**
- a **Gemini** shop assistant and AI-assisted listing

The UI is in **English, Telugu, Tamil and Hindi**, with light and dark themes.

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/shops-nearby.jpg" width="200" alt="Shops near you"><br/><sub><b>Shops near you</b></sub></td>
    <td align="center"><img src="docs/screenshots/shop-items.jpg" width="200" alt="Shop catalogue"><br/><sub><b>Shop catalogue</b></sub></td>
    <td align="center"><img src="docs/screenshots/shop-assistant.jpg" width="200" alt="AI shop assistant"><br/><sub><b>AI shop assistant</b></sub></td>
    <td align="center"><img src="docs/screenshots/recommendations.jpg" width="200" alt="Personal recommendations"><br/><sub><b>Recommendations</b></sub></td>
  </tr>
</table>
</div>

---

## Features

**Customers**
- Find shops and products nearby, using browser location, an OpenStreetMap address search with a map pin, saved addresses or city presets.
- Search across nearby shops with RediSearch. If Redis is unavailable, search falls back to the database.
- Use the cart (saves automatically), wishlist, and checkout with Razorpay (UPI, cards, netbanking).
- Track orders live: the rider's GPS position updates on a Leaflet map, and customer, merchant and rider share an order chat.
- Rate items 1–5 stars, leave comments, see similar items and get **personal recommendations**.
- Ask the **AI shop assistant** about prices, products, deals or the shop itself, for example "anything under ₹50?".

**Merchants**
- Create the shop once; manage inventory with Cloudinary images.
- **AI listing**: Gemini fills in the name, description, categories and an estimated price from a photo and/or a title.
- **Barcode scan-to-list**: scan the barcode and the product details come from Open Food Facts.
- Accept and fulfil orders; see revenue, average order value and best-selling items, and export them as CSV.

**Carriers**
- See nearby orders ready for pickup, assigned deliveries, delivery history and earnings.
- Stream live GPS to the order room; customers confirm delivery with an OTP.

**Admins**
- Search users and shops; ban shops or carriers and block users (blocked users are redirected to a `/blocked` page).
- Work through the complaints queue and send transactional email.

---

## How the main features work

<details>
<summary><b>AI shop assistant</b>: answers about prices, products and the shop</summary>

<br/>

`frontend/src/app/api/shop-assistant/route.js` is a Next.js API route:

1. **Classifies** the question as product, shop info or small talk. It uses keyword rules first and Gemini when the rules can't decide.
2. **Grounds** the answer in real data. It loads the shop's catalogue or details from the backend and gives Gemini only those products, so the assistant can't make products up.
3. **Remembers** the last 6 turns, so follow-ups like "which one is cheapest?" work.
4. **Returns product cards** only for products the answer actually names. The chat widget shows **bold**, lists and links, plus a card for each named product that opens its page.
</details>

<details>
<summary><b>Recommendations</b>: based on what you buy, from shops near you</summary>

<br/>

`GET /api/customer/recommendations/:clerkId` counts the categories in the customer's recent orders and keeps the top three. It then returns in-stock items in those categories from shops **within 11 km**, ranked by rating and then by units sold; items from banned shops are left out. If no location is set, it uses the shops the customer has ordered from before. New customers get the best-rated, best-selling items nearby.
</details>

<details>
<summary><b>AI product listing</b> (Gemini Vision) and <b>barcode scan-to-list</b></summary>

<br/>

- **AI listing.** The Add Item and Edit Item pages send the photo and/or title to `POST /api/merchant/ai/generateFromImage`. Gemini 2.5 Flash returns strict JSON with the name, description, categories and an estimated price in ₹. If the JSON doesn't parse, it retries once at a lower temperature.
- **Barcode decoding.** Decoders are tried in this order: the browser's `BarcodeDetector`, then ZXing, then Quagga2, then Tesseract OCR. Each runs over 13 image variants (contrast, threshold, crop, rotation), which handles poor photos.
- **Product lookup.** The decoded code is looked up on Open Food Facts. If that has no price, Gemini estimates one.
</details>

<details>
<summary><b>Real-time orders and chat</b> (Socket.IO and Redis)</summary>

<br/>

- Customer, merchant and carrier join an `order:{id}` room. The carrier sends `location:update` events, which move the rider on the customer's map.
- Chat messages are stored in a Redis list, `chat:{orderId}`, using `RPUSH` + `LTRIM -200 -1` + `EXPIRE 7d`.
- On reconnect, the server sends the history back with `LRANGE`. Chat therefore survives page reloads without a database table and cleans itself up.
</details>

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), React 19, Tailwind CSS v4, Ant Design 5, MUI 7, Framer Motion 12, Leaflet + OpenStreetMap (Nominatim and OSRM), react-i18next |
| Backend | Express 5 (ES modules), Socket.IO, Supabase (PostgreSQL), Redis (RedisJSON + RediSearch), Cloudinary, Multer, Razorpay, Nodemailer with a Mailjet fallback |
| Auth | Clerk (role-based routing in Next middleware, JWT checks in an Express `requireAuth` middleware, live blocked-user check) |
| AI | Google Gemini 2.5 Flash (shop assistant, product listing, image descriptions) |
| Quality | pytest + Playwright (E2E), Lighthouse 13, ESLint |

**Design system ("Haat")**
- Colours: warm paper-and-ink neutrals, a petrol-teal primary and a marigold highlight, all defined as CSS variables, with light and dark themes and no flash on load.
- Typography: Fraunces for headings, Instrument Sans for body text, and Noto Devanagari, Telugu and Tamil for Indic scripts.
- Logo: a custom spiral "G" (`components/ui/BrandMark.jsx`).

---

## Testing and quality

The full report is in **[docs/TESTING.md](docs/TESTING.md)**: what each test checks, the bugs it guards against, and what isn't covered yet.

| Suite | What it covers | Result |
|---|---|---|
| **API tests** (`tests/api`, pytest) | Location filtering (haversine check), search, similar items, comments, **401 on all protected routes**, admin gating, **no merchant bank details in public data**, CORS | **33 / 33 pass** |
| **Browser E2E** (`tests/e2e`, Playwright + Chrome) | Public pages with no JS errors, redirects for signed-out users, theme with no flash, admin login errors, mobile menu keyboard support, `robots.txt` | **18 / 18 pass** |
| **Lighthouse** (`tests/lighthouse`, production build) | Performance, accessibility, best practices and SEO on 5 pages, mobile and desktop | see below |

**Lighthouse 13, production build** (mobile figures use Lighthouse's slow-4G emulation):

| Page | Perf (mobile / desktop) | Accessibility | SEO | Desktop LCP | CLS |
|---|:---:|:---:|:---:|:---:|:---:|
| `/` | 75 / 98 | **100** | **100** | 1.0 s | 0 |
| `/about` | 91 / 100 | **100** | **100** | 0.6 s | 0.002 |
| `/sign-in` | 88 / 97 | **100** | **100** | 1.2 s | 0 |
| `/sign-up` | 87 / 97 | **100** | **100** | 1.1 s | 0 |

The audits led to fixes for three issues:

| Issue | Fix | Result |
|---|---|---|
| `robots.txt` redirected to the sign-in page | Added a valid `robots.txt` and made it a public route | SEO 91–92 → 100 |
| Footer headings skipped a level | Fixed the heading levels | Accessibility 98 → 100 |
| Slow hero image on the home page | Moved it to `next/image` with `priority` | Mobile LCP 5.3 s → 4.6 s |

Best practices scores 77 only because of the cookie set by Clerk's development instance; a production instance fixes it.

```bash
pip install -r tests/requirements.txt
python -m pytest                                  # needs backend on :5000 and frontend on :3000
python tests/lighthouse/run_lighthouse.py         # needs a production build: npm run build && npx next start -p 3000
```

---

## Getting started

### Prerequisites
- Node.js 18+ and npm
- Accounts for [Clerk](https://clerk.com), [Supabase](https://supabase.com), [Cloudinary](https://cloudinary.com), [Razorpay](https://razorpay.com) (test keys) and [Google AI Studio](https://aistudio.google.com) (Gemini)
- Redis Stack (Redis Cloud or local). This is optional: without it, search falls back to the database and chat history isn't kept.
- An SMTP account such as a Gmail app password, and optionally [Mailjet](https://mailjet.com) as a fallback

### Install and run

```bash
git clone https://github.com/PranavNagaraji/Gathr-ecommerce.git
cd Gathr-ecommerce

cd backend  && npm install && npm run dev    # http://localhost:5000
cd frontend && npm install && npm run dev    # http://localhost:3000 (in a second terminal)
```

> [!NOTE]
> Run the frontend on port **3000**: the backend's CORS policy only allows `http://localhost:3000` and the deployed domain.

### Database migration
Create the item-rating table once, in the Supabase SQL editor: [`backend/migrations/001_create_item_rating.sql`](backend/migrations/001_create_item_rating.sql).

### Environment variables

<details>
<summary><b>frontend/.env</b></summary>

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_BASE_URL=http://localhost:3000

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/auth-callback

# Gemini, used by the shop assistant API route
GOOGLE_API_KEY=...

# Maps: OpenStreetMap + Leaflet need no key. Both of these are optional.
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
NEXT_PUBLIC_LOCATIONIQ_API_KEY=

# Firebase (auxiliary services)
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```
</details>

<details>
<summary><b>backend/.env</b></summary>

```env
FRONTEND_URL=http://localhost:3000

CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...

SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_DB_URL=postgresql://postgres.YOUR_PROJECT_ID:PASSWORD@aws-0-ap-south-1.pooler.supabase.com:5432/postgres

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

GEMINI_API_KEY=...

RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...

# Optional; without it the backend starts after 3 connection attempts and uses database fallbacks
REDIS_URL=redis://default:PASSWORD@HOST:PORT

# Email: SMTP first, then Mailjet. On Render (RENDER=true) SMTP is skipped, because outbound SMTP ports are blocked there.
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=you@gmail.com
SMTP_PASS=your-app-password
MJ_APIKEY_PUBLIC=...
MJ_APIKEY_PRIVATE=...
MJ_SENDER_EMAIL=sender@yourdomain.com

# Delivery fees
GST_RATE=0
DELIVERY_BASE_KM=2
DELIVERY_BASE_FEE=30
DELIVERY_PER_KM_FEE=10
```
</details>

> [!WARNING]
> Never commit `.env` files; both are git-ignored.

---

## Project structure

```
Gathr/
├── frontend/                     Next.js 15 App Router
│   ├── public/                   Images, logo.svg / logo.png, placeholder.png
│   └── src/
│       ├── app/
│       │   ├── customer/         dashboard, getShops (shop, item, about), cart, checkout, orders, wishlist, profile
│       │   ├── merchant/         dashboard, inventory, addItem, editItem, allOrders, createShop, updateShop, contact, profile
│       │   ├── carrier/          dashboard, nearbyOrders, assignedDeliveries, deliveryHistory, profile
│       │   ├── admin/            login, user and shop moderation, complaints, mail
│       │   ├── api/shop-assistant/   Gemini shop assistant (server route)
│       │   ├── sign-in/ sign-up/ auth-callback/ sso-callback/ blocked/
│       │   ├── robots.js         robots.txt
│       │   └── layout.jsx        Fonts, theme script, providers
│       ├── components/           Navbar, Footer, Hero, ChatbotWidget, maps, charts, theme/, ui/ (BrandMark, modals)
│       ├── lib/                  api, geo (Nominatim/OSRM), geolocation, i18n, firebase
│       └── middleware.jsx        Clerk role-based route protection
├── backend/                      Express 5 + Socket.IO
│   ├── controllers/              customer, merchant, delivery, order, admin, complaints, notify, AI
│   ├── routes/                   one router per area
│   ├── redis/                    client (bounded retries), RediSearch index, seeding
│   ├── migrations/               SQL migrations
│   ├── product_discovery/        demo catalogue seed scripts (Pexels → Cloudinary → Supabase)
│   └── utils/                    requireAuth (Clerk + block check), mailer, shop hours
├── tests/
│   ├── api/                      pytest API tests
│   ├── e2e/                      Playwright browser tests
│   └── lighthouse/               Lighthouse runner + results.json
└── docs/
    ├── TESTING.md                Test and quality report
    └── screenshots/
```

---

## API reference (main routes)

| Area | Method and endpoint | Auth |
|---|---|---|
| Shops | `POST /api/customer/getShops` (nearby), `GET /api/customer/getShop/:id`, `GET /api/customer/getShopItem/:shopId` | Public |
| Search | `POST /api/customer/searchLocalItems`, `GET /api/customer/items/:itemId/similar` | Public |
| Reviews | `GET /api/customer/getComments/:itemId`; `POST /api/customer/addComment`, `deleteComment`, `addRating`, `getRating`, `canRate` | Clerk for writes |
| Cart and wishlist | `POST /api/customer/addToCart`, `deleteFromCart`, `getCart`, `wishlist/{add,remove,list}` | Clerk |
| Recommendations | `GET /api/customer/recommendations/:clerkId?lat&long` | Clerk |
| Merchant | `POST /api/merchant/{add_shop,add_items,get_items,get_shop,show_orders}`, `PUT /api/merchant/{update_shop,update_items,update_order_status}`, `POST /api/merchant/ai/generateFromImage` | Clerk |
| Orders and delivery | `/api/order/*`, `/api/delivery/*` | Clerk |
| Payments | `POST /razorpay/{create-order-from-cart,verify-payment,payment-status,refund}`, `POST /razorpay/webhook` | HMAC signature checks |
| Admin | `GET /api/admin/search/{users,shops}`, `POST /api/admin/{banShop,banCarrier,blockUser,mail}`, `/api/complaints/*` | Admin header |
| OTP | `POST /api/otp/` (send, or verify when `otp` is included) | Public |

---

## License

Built as a software engineering capstone project, for educational and demonstration use.

<sub>Maintainer: pranavnagaraji22@gmail.com · Last updated December 2026</sub>
