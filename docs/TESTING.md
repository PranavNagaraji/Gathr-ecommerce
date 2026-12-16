# Testing & Quality Report — Gathr

This document covers how Gathr was tested, what each test checks, the results, and what is **not** covered yet.
Testing has four layers:

| Layer | Tool | Scope | Result |
|---|---|---|---|
| Backend API tests | `pytest` + `requests` | 33 black-box tests against the running Express server | **33 / 33 pass** |
| Browser end-to-end tests | `pytest` + Playwright (real Chrome) | 18 tests of the signed-out user experience | **18 / 18 pass** |
| Performance, accessibility, SEO | Google Lighthouse 13 | 5 public pages × mobile and desktop | **Accessibility 100 on every page** (details below) |
| Manual end-to-end pass | Browser, signed in as each role | Customer, merchant, carrier and admin flows | All flows listed below work; the gaps are listed |

Static checks were run alongside: ESLint (no new errors) and a full production build (`next build`, 40/40 pages generated).

---

## 1. Running the tests

Requirements: Python 3.10+, Node 18+, Google Chrome.

```bash
pip install -r tests/requirements.txt

# terminal 1 — backend
cd backend && npm start                                 # http://localhost:5000

# terminal 2 — frontend (production build, so results match what users get)
cd frontend && npm run build && npx next start -p 3000  # http://localhost:3000

# terminal 3 — from the repo root
python -m pytest                                        # API + browser tests
python tests/lighthouse/run_lighthouse.py               # Lighthouse audits
```

| Setting | Default | Purpose |
|---|---|---|
| `GATHR_API_URL` | `http://localhost:5000` | Backend under test |
| `GATHR_WEB_URL` | `http://localhost:3000` | Frontend under test |
| `GATHR_TEST_LAT` / `GATHR_TEST_LONG` | Kurnool (15.808, 78.036) | A location with at least one shop nearby |
| `GATHR_BROWSER_CHANNEL` | `chrome` | Browser Playwright drives (`msedge` also works) |

The frontend must run on port 3000, because the backend's CORS policy only allows that origin locally.

**Safety.** Every automated test is **read-only**: nothing is created, changed or deleted in the database. If a server isn't running, its test group is *skipped* rather than failed.

---

## 2. Backend API tests — `tests/api/test_backend_api.py` (33 tests)

These treat the backend as a black box over HTTP. Tests marked **Regression** guard a bug that was fixed in this round of work.

### Health
| Test | What it checks |
|---|---|
| `test_backend_is_up` | The server answers on `/`. |

### Shops and location filtering
| Test | What it checks |
|---|---|
| `test_nearby_shops_are_within_radius` | Every shop returned for a location is within the 11 km search radius. The test computes the great-circle (haversine) distance itself and allows for the corners of the bounding box the backend uses. |
| `test_no_shops_in_the_middle_of_the_ocean` | A location with no shops returns an empty list, not an error. |
| `test_public_shop_data_hides_payout_details` | **Regression / security.** The public shop endpoints used to return the merchant's bank account number and UPI ID to any visitor. They must no longer include `account_no` or `upi_id`. |
| `test_shop_owner_info_returns_name_and_address` | **Regression.** This endpoint queried a column that doesn't exist and always returned 404, which broke the shop assistant's "where is the shop?" answers. |
| `test_unknown_shop_is_404` | Unknown shop IDs return 404, not 500. |

### Items, search, similar items, comments
| Test | What it checks |
|---|---|
| `test_shop_items_have_required_fields` | Every item belongs to the shop it was listed under and has a name, a price ≥ 0 and a quantity ≥ 0. |
| `test_item_detail_matches_listing` | The item page's data matches the listing, and any rating is between 1 and 5. |
| `test_item_search_returns_only_nearby_items` | **Regression.** Search returns the paging fields (`page`, `total`, `hasNext`…) and respects `limit`. It used to fail with 500 whenever Redis was unreachable; it now falls back to the database. |
| `test_item_search_matches_query` | Searching for a word from a real item's name finds that item. |
| `test_item_search_requires_location` | Search without coordinates is rejected with 400. |
| `test_similar_items_exclude_the_item_itself` | "Similar items" never includes the item being viewed and respects `limit`. |
| `test_comments_list_shape` | Comments include the author and a valid avatar URL or `null`. **Regression:** it used to point to a dead placeholder-image service. |

### Authentication and authorisation (18 parameterised cases)
| Test | What it checks |
|---|---|
| `test_protected_routes_reject_missing_token` (×11) | Commenting, rating, cart, wishlist, recommendations, saved addresses and merchant order history all return **401** without a Clerk session token. |
| `test_protected_routes_reject_forged_token` (×4) | A made-up bearer token is also rejected with 401. |
| `test_admin_routes_reject_requests_without_admin_header` (×3) | Admin user search, shop search and the complaints list are refused without admin credentials. |

### CORS
| Test | What it checks |
|---|---|
| `test_cors_allows_patch_for_complaint_resolution` | **Regression.** `PATCH` was missing from the allowed methods, so the browser blocked the admin's "Resolve complaint" button. |
| `test_cors_does_not_allow_unknown_origins` | Other websites can't call the API from a browser. |

---

## 3. Browser end-to-end tests — `tests/e2e/test_public_pages.py` (18 tests)

These drive a real Chrome browser through Playwright, as a signed-out visitor.

| Test | What it checks |
|---|---|
| `test_public_page_loads_without_script_errors` (×5) | `/`, `/about`, `/sign-in`, `/sign-up` and `/admin/login` load with a 2xx status and **no uncaught JavaScript errors**. |
| `test_navbar_shows_brandmark_and_home_link` | The navbar renders the spiral "G" logo as an inline SVG hidden from screen readers, plus a working Home link. |
| `test_favicon_and_logo_assets_are_served` | `icon.png`, `logo.png` and `logo.svg` are served with the right content types. |
| `test_robots_txt_hides_private_areas` | **Regression.** `/robots.txt` returns 200 and blocks search engines from `/customer/`, `/merchant/`, `/carrier/` and `/admin/`. It used to redirect to the sign-in page. |
| `test_theme_follows_os_preference_without_flash` (×2) | With no saved choice, the page starts in the operating system's light or dark mode **before React loads**, so the page doesn't flash the wrong theme. |
| `test_saved_theme_overrides_os_preference` | A saved theme choice wins over the OS setting. |
| `test_role_areas_redirect_signed_out_users_to_sign_in` (×3) | Customer, merchant and carrier dashboards redirect signed-out visitors to `/sign-in`. |
| `test_admin_login_rejects_wrong_credentials` | Wrong admin credentials show an accessible error alert and keep the user on the login page. |
| `test_admin_login_does_not_reveal_credentials_in_placeholders` | **Regression.** The admin login form used to show real-looking credentials as placeholder text. |
| `test_mobile_menu_opens_and_closes_with_escape` | On a 375 px phone screen the menu opens, sets `aria-expanded`, and closes with the Escape key. |
| `test_page_has_one_h1_and_a_language` | Each page has exactly one `<h1>` and declares its language, for screen readers. |

Final run: `51 passed in 22.86s`.

---

## 4. Lighthouse audits — `tests/lighthouse/run_lighthouse.py`

Run against the **production build** (`next build` + `next start`). The mobile runs use Lighthouse's default Moto G Power emulation with slow-4G throttling; the desktop runs use the desktop preset. The script writes a summary to [`tests/lighthouse/results.json`](../tests/lighthouse/results.json); full JSON reports go to `tests/lighthouse/reports/`, which is git-ignored.

### Final scores

| Device | Page | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| mobile | `/` | 75 | 100 | 77 | 100 | 3.0 s | 4.6 s | 190 ms | 0 |
| mobile | `/about` | 91 | 100 | 77 | 100 | 2.7 s | 2.7 s | 130 ms | 0 |
| mobile | `/sign-in` | 88 | 100 | 77 | 100 | 3.0 s | 3.0 s | 120 ms | 0 |
| mobile | `/sign-up` | 87 | 100 | 77 | 100 | 3.0 s | 3.0 s | 130 ms | 0.019 |
| mobile | `/admin/login` | 84 | 100 | 77 | 63\* | 3.0 s | 3.0 s | 250 ms | 0 |
| desktop | `/` | 98 | 100 | 77 | 100 | 0.8 s | 1.0 s | 0 ms | 0 |
| desktop | `/about` | 100 | 100 | 77 | 100 | 0.6 s | 0.6 s | 0 ms | 0.002 |
| desktop | `/sign-in` | 97 | 100 | 77 | 100 | 0.8 s | 1.2 s | 0 ms | 0 |
| desktop | `/sign-up` | 97 | 100 | 77 | 100 | 0.8 s | 1.1 s | 0 ms | 0 |
| desktop | `/admin/login` | 99 | 100 | 77 | 63\* | 0.8 s | 0.8 s | 0 ms | 0 |

\* Intentional: `robots.txt` blocks `/admin/`, so Lighthouse reports that page as "not indexable". The admin login page should not appear in search results.

### What the first audit found, and what changed

| Finding (first run) | Fix | After |
|---|---|---|
| SEO 91–92: *robots.txt is not valid*. The auth middleware redirected `/robots.txt` to the sign-in page. | Added `app/robots.js` and made `/robots.txt` a public route. | SEO **100** |
| Accessibility 98 on `/admin/login`: footer headings jumped from `h1` to `h3`. | Footer column titles are now `h2`. | A11y **100** everywhere |
| Home page LCP 5.3 s on mobile. The hero photo was a plain `<img>` that faded in with an animation. | Homepage photos now use `next/image` (resized to the screen and served as WebP, with lazy loading below the fold). The hero image is `priority` and no longer waits for an animation. | Mobile LCP 5.3 s → **4.6 s**; desktop LCP 1.3 s → **1.0 s**. Possible image savings fell from 134 KiB to 13 KiB. |

### Known remaining items (not fixable in app code)
- **Best practices 77 on every page.** Both failing audits (*third-party cookies* and *issues logged in DevTools*) come from Clerk's **development** instance (`*.clerk.accounts.dev`), which sets a Cloudflare cookie from a third-party domain. A Clerk production instance on the app's own domain removes this.
- **Mobile performance on `/`.** The remaining load time is mostly time-to-first-byte (the page is rendered per request because the Clerk middleware runs on it) and about 145 KiB of Clerk's own JavaScript.

---

## 5. Manual end-to-end pass (signed in as each role)

Done in a real browser against the local backend and the live Supabase database, while fixing the bugs listed in the README.

| Role | Flow | Result |
|---|---|---|
| Customer | Set location: browser location (denied and granted), city presets, saved address | ✅ Clear inline error when location is denied |
| Customer | Nearby shops, shop page, item search, item page | ✅ |
| Customer | **Rate an item** (1–5 stars) | ✅ Saved in `itemRating`; the average is shown to 1 decimal |
| Customer | **Post / delete a comment** | ✅ New comment appears without a page reload |
| Customer | Cart, wishlist, orders list, order detail, profile | ✅ Checkout page viewed only; no payment was made |
| Customer | **Recommendations** panel | ✅ Shows items from nearby shops in the customer's most-ordered categories |
| Customer | **Shop assistant (AI chat)**: "anything under 50?", "which one is cheapest?" (follow-up), "where is the shop?", "hi" | ✅ Correct answers, formatted lists and bold text, a working Maps link, product cards with photos |
| Merchant | Dashboard, inventory, all orders, update shop, edit item, profile | ✅ Revenue matches the database (₹3,027.70) |
| Carrier | Dashboard, nearby orders, assigned deliveries, history, profile | ✅ Earnings match the database (14 orders, ₹11,076.70) |
| Admin | Login, user search, shop search, complaints list | ✅ |

### Not covered yet
- **Admin ban, block, resolve and bulk email** were not run, because they change real accounts or send real email. The CORS fix that unblocks "Resolve" is covered by an automated test.
- **Payment** (Razorpay) and **live delivery tracking** need a test payment and two devices.
- **Signed-in automated tests.** These need a dedicated Clerk test user. A good next step is Clerk's [testing tokens](https://clerk.com/docs/testing/overview) with Playwright.
- The test suite is not yet in CI. It is ready for a GitHub Actions job that starts both servers and runs `pytest`.

---

## 6. Static checks

| Check | Command | Result |
|---|---|---|
| Lint | `cd frontend && npx eslint src` | No new errors. 21 errors already existed (`no-html-link-for-pages` ×10, `no-unescaped-entities` ×11). |
| Production build | `cd frontend && npm run build` | ✅ Compiled; 40/40 pages generated |
| Backend syntax | `node --check` on every changed controller | ✅ |
