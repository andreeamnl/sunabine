# SunaBine

A booking platform for live performers. Event organisers browse musicians, bands and other artists, check when they're free, and send a booking request for a specific date and time slot. Performers manage their profile, media, availability and incoming bookings from a dashboard.

The interface is in Romanian and Russian (switch in the header).

**Live site:** https://sunabine.onrender.com

## Features

**For clients**
- Browse performers and filter by name, genre and location
- View performer profiles with bio, photos and videos
- See a performer's available dates and time slots on a calendar
- Log in and send a booking request (date, time slot, event type, location, message). Visitors who aren't logged in see the performer's contact details instead
- See and cancel their bookings from the dashboard

**For performers**
- Register as a performer with genre, location, bio and contact details
- Edit profile, profile picture and banner
- Upload photos and videos to a media gallery (via Cloudinary)
- Set availability by date and time slot
- Confirm or reject incoming booking requests

## Tech stack

| Part | Stack |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand, React Router, Axios, date-fns |
| Backend | Node.js, Express, Mongoose, JWT auth (cookie or `Authorization` header), bcrypt |
| Database | MongoDB (MongoDB Atlas in production) |
| Media | Cloudinary upload widget |
| Hosting | Render (static site + web service) |

## Project structure

```
sunabine/
├── .github/workflows/           # Checks on every push; nightly database backup
├── perform-hub-main/            # Frontend (React + Vite)
│   ├── public/                  # Static images
│   ├── scripts/seo-files.mjs    # After each build: robots.txt, sitemap, link-preview pages
│   └── src/
│       ├── components/          # Shared pieces: PerformerCard, StoryViewer, NewPostEditor, NotificationBell, …
│       │   └── dashboard/       # The dashboard's header, shortcut cards, tabs and tab contents
│       ├── config/              # Site address, legal details
│       ├── hooks/               # Page titles, story viewer, the dashboard's editors, notifications
│       ├── i18n/                # Languages: setup, Russian texts (ru.js), Romanian count forms (ro.js)
│       ├── pages/               # One file per page (HomePage, PerformerProfile, Dashboard, Stats, …)
│       ├── store/               # Zustand stores: auth, performers, bookings, notifications
│       └── utils/               # Text, dates, images, uploads, error messages
└── perform-hub-backend-main/    # Backend (Express API)
    ├── app.js / server.js       # The app (used by tests) / starting it
    ├── emails/                  # Email texts and who gets which
    ├── middleware/              # Login check, input validation, rate limits
    ├── models/                  # User, Booking, Notification
    ├── routes/                  # auth, performers, bookings, notifications, stats
    ├── scripts/                 # seed (sample data), backup, restore, email previews
    ├── tests/                   # Vitest + Supertest, in-memory MongoDB
    ├── utils/                   # Booking rules, emails, backups, stats, deleting accounts, logging
    └── validation/              # Input rules (zod)
```

## Running locally

### Prerequisites

- Node.js 22 (20.19 or newer works too; the database library needs at least that)
- A MongoDB database — a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB
- A [Cloudinary](https://cloudinary.com) account with an **unsigned** upload preset (only needed for media uploads)

### 1. Backend

```bash
cd perform-hub-backend-main
npm install
```

Copy `perform-hub-backend-main/.env.example` to `perform-hub-backend-main/.env` and fill it in:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the API listens on | `8000` |
| `MONGODB_URI` | MongoDB connection string. **Use a development database, never production** | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/sunabine_dev` |
| `JWT_SECRET` | **Required.** Signs login tokens. Use a random value of at least 32 characters, e.g. from `openssl rand -hex 32`. The server won't start without it | |
| `CLIENT_URL` | Frontend URL, allowed by CORS | `http://localhost:5173` |
| `NODE_ENV` | Set to `production` in production (enables secure cookies) | |

Fill the development database with sample data:

```bash
npm run seed
```

This creates 6 performers, 2 clients and 4 bookings. All sample accounts use the password in `SEED_PASSWORD` (in `.env`; if it's empty, the script makes up one and prints it at the end); for example, log in as performer `aurora@example.test` or client `ana@example.test`. The script deletes all users and bookings first, so it only runs when the database name ends in `_dev` or `_test`. It refuses to touch any other database. Run it again any time to reset your local data.

Start the API with auto-reload:

```bash
npm run dev
```

The API runs at `http://localhost:8000` and responds with `API is running` on `/`.

### 2. Frontend

```bash
cd perform-hub-main
npm install
```

Copy `perform-hub-main/.env.example` to `perform-hub-main/.env` and fill it in:

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend base URL (no trailing slash) | `http://localhost:8000` |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset | |

Start the dev server:

```bash
npm run dev
```

Open http://localhost:5173.

Other scripts: `npm run build` (production build to `dist/`), `npm run preview` (serve the build), `npm run lint`.

> Both `.env` files are git-ignored. Never commit them.

## Tests

The backend has an automated test suite covering accounts, performer profiles, availability, the booking flow and basic security:

```bash
cd perform-hub-backend-main
npm test
```

Tests run against a temporary MongoDB started in memory, so they never touch Atlas and need no `.env`. The first run downloads a MongoDB binary, which is cached afterwards. Use `npm run test:watch` to re-run tests as you edit.

When adding a test for a known problem that isn't fixed yet, tag its title with the change that will fix it (for example `[piece 6]`), so the failure is expected; remove the tag once it passes.

### Checks on GitHub

Every push to any branch, and every pull request into `main`, runs [`.github/workflows/checks.yml`](.github/workflows/checks.yml) on GitHub Actions with Node.js 22 (the version Render uses):

- **API tests**: `npm test` in `perform-hub-backend-main`
- **Website lint and build**: `npm run lint` and `npm run build` in `perform-hub-main`
- **Dependency audit** in both: fails on known high or critical security issues in the packages the live site uses (`npm audit --omit=dev --audit-level=high`)

Results appear as a green tick or red cross next to each commit on GitHub, and under the repository's **Actions** tab. To run the same checks locally before pushing:

```bash
(cd perform-hub-backend-main && npm test) && (cd perform-hub-main && npm run lint && npm run build)
```

### Speed and accessibility

Checked on the live site with [Lighthouse](https://developer.chrome.com/docs/lighthouse) 13.6 (9 December 2026), on a simulated mid-range phone with slow 4G and on desktop, for the home page, the artists page, an artist's profile and the login page:

| | Phone | Desktop |
|---|---|---|
| Performance | 92–99 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 (login is kept out of search results on purpose) | 100 |

Nothing on any page moves while it loads. On a slow phone connection the largest photo on the artists page and on profiles appears after about 3 seconds (Google's "good" is under 2.5): the photo can only start loading once the app and the list of artists have arrived. Getting under that would need pages rendered on the server.

What keeps it there: pages people rarely land on first (login, sign-up, password, legal, dashboard), the booking form and the photo viewer are downloaded only when opened; the first photos on screen load first and the home page's photo starts downloading with the page; loading placeholders are a screen tall and built separately from the page they stand in for, so nothing jumps when it appears; text and buttons meet the 4.5:1 contrast standard. To check again:

```bash
npx lighthouse@13.6.0 https://sunabine.onrender.com/browse --view
```

## API

All routes are prefixed with `/api`. 🔒 = requires login.

| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | Create a client or performer account |
| POST | `/auth/login` | Log in, returns a JWT (also set as a cookie) |
| POST | `/auth/logout` | Clear the auth cookie |
| GET | `/auth/me` 🔒 | Current user |
| POST | `/auth/forgot-password` | Email a link to choose a new password (same answer whether or not the account exists) |
| POST | `/auth/reset-password` | Set a new password with the link's `token` |
| DELETE | `/auth/me` 🔒 | Delete the account (needs `password`); see "Deleting an account" |
| GET | `/performers/search` | The artists page: `q`, `gen`, `oras`, `data` (free on that date), `sort` (`recommended` or `newest`), `page`, `limit` (≤ 48). Answers 24 cards at a time with `total` and `hasMore` |
| GET | `/performers/featured` | The home page's six recommended artists (see "How artists are ordered") |
| GET | `/performers/filters` | The genres and cities to offer in the filters (cities grouped however they're spelled) |
| GET | `/performers` | Every performer's full public profile (used by the build's sitemap and link previews) |
| GET | `/performers/:id` | Performer profile (without email or phone) |
| PUT | `/performers/profile` 🔒 | Update own profile and media |
| POST | `/performers/availability` 🔒 | Performers only: set own available dates and time slots |
| POST | `/bookings` 🔒 | Create a booking request |
| GET | `/bookings/availability` | Check whether a time slot is still free (`performerId`, `date`, `startTime`, `endTime`) |
| GET | `/bookings/performer` 🔒 | Performers only: bookings received |
| GET | `/bookings/client` 🔒 | Bookings made by the logged-in client. The performer's email and phone are included only for confirmed bookings |
| PUT | `/bookings/:id/status` 🔒 | Performer confirms or rejects a pending booking (`{ "status": "confirmed" \| "rejected" }`) |
| PUT | `/bookings/:id/cancel` 🔒 | Cancel a booking (see rules below) |

Log in by sending the token as `Authorization: Bearer <token>` or via the `token` cookie. Tokens in the URL are not accepted.

### Input rules

Every route checks its input (see `perform-hub-backend-main/validation/schemas.js`). Invalid input gets a `400` that names each problem:

```json
{ "code": "VALIDATION_ERROR", "message": "Please enter a valid email address",
  "errors": [{ "field": "email", "message": "Please enter a valid email address" }] }
```

Main rules: valid email (stored lowercase), password of at least 8 characters, bio up to 500 characters, image and media links must be `https://`, dates as `YYYY-MM-DD` and not in the past, times as `HH:MM` with the end after the start. Unknown fields are ignored. Malformed JSON gets `400 INVALID_JSON`, and request bodies over 100 KB get `413 PAYLOAD_TOO_LARGE`.

### Booking rules

- Bookings start as `pending`. Only the booked performer can move them to `confirmed` or `rejected`; nothing moves back to `pending`.
- The **client** can cancel a pending or confirmed booking until **48 hours** before it starts (Moldovan time). After that they need to contact the performer.
- The **performer** can cancel a confirmed booking at any time but must send a `reason`. Pending bookings are rejected, not canceled.
- Canceled and rejected bookings are final, and their time slot becomes free again. Cancellations record `canceledBy`, `canceledAt` and, for performers, `cancellationReason`.
- Errors from these rules include a `code` (e.g. `CANCELLATION_WINDOW_CLOSED`, `INVALID_TRANSITION`, `REASON_REQUIRED`, `SLOT_TAKEN`) so the frontend can show its own message.

### Notifications on the website

Every booking event that sends an email also saves a notification for the person it concerns (`emails/notifyBooking.js`, model `Notification`): a new request or a client's cancellation for the performer; an answer or a performer's cancellation for the client. The bell in the header (`src/components/NotificationBell.jsx`) shows the unread count, checked every minute and when the tab becomes visible; opening it lists the latest 30 and marks them read. Notifications delete themselves after 90 days (a TTL index), and with the account.

| Method | Route | Description |
|---|---|---|
| GET | `/notifications` 🔒 | Latest 30 notifications and the unread count |
| GET | `/notifications/unread-count` 🔒 | Just the unread count |
| POST | `/notifications/read` 🔒 | Mark all as read |

### How artists are ordered

The artists page lists "Recomandate" first (or newest first), and the home page shows six recommended artists. Both come from a score from 0 to 100 that each artist gets from what they do on SunăBine, not from page views (`perform-hub-backend-main/utils/ranking.js`):

| Part | Points |
|---|---|
| Free dates in the next 60 days (5 or more = full points) | up to 25 |
| Reliability: share of requests answered (15) and how fast (10) | up to 25 |
| Track record: confirmed bookings, each one adding less | up to 20 |
| Profile: photo, description, banner, photos and videos | up to 15 |
| New on SunăBine: full at first, gone after 45 days | up to 15 |
| Requests left unanswered for a week, confirmed bookings the artist canceled | down to −20 |

Reliability starts from an assumed average and moves towards the artist's own record as answers add up, so one quick answer can't put a new artist above someone with fifty. Artists who are **ready to book** (photo, description and a free date in the next 90 days) always come before the rest.

The home page takes the best five ready artists of each genre and picks six of them, the higher scores more likely, at most two per genre; the choice changes once a day, so more artists get seen. If fewer than six are ready, artists with a photo fill the row.

Scores are stored on each artist, so ordering thousands is a plain indexed query (tested with 5,000 artists and 20,000 bookings: each page of 24 in under 50 ms, 9 KB). They're recalculated when an artist's profile, dates or bookings change, and for everyone when the server starts and every 6 hours while people browse. To change the weights, edit `RANKING` and `scorePerformer` in `utils/ranking.js`; `tests/ranking.test.js` describes the intended behaviour.

### Search engines

- Every page sets its own title, description and main address (`perform-hub-main/src/hooks/usePageMeta.js`): e.g. an artist's profile is "Trio Aurora – Jazz, Chișinău | SunăBine", described by their bio and by schema.org `MusicGroup` data. Private pages (dashboard, stats, login and password pages) are marked `noindex`, and unknown addresses show a "Pagina nu a fost găsită" page.
- `index.html` holds the defaults, including the image and text used when the site's link is shared.
- After `vite build`, `scripts/seo-files.mjs` writes `robots.txt` and `sitemap.xml` into `dist/`, listing every artist's profile from the API (`VITE_API_URL`); without the API (as in the GitHub checks) the sitemap lists only the fixed pages.
- **Link previews per artist:** the same script writes `dist/performer/<id>/index.html` for every artist: the website's page with the artist's own title, bio and picture (banner, else first photo or video frame, else profile picture, cropped by Cloudinary to 1200×630) between the `page-meta` markers of `index.html`. Apps that build previews without running JavaScript (WhatsApp, Facebook, Telegram) read these; people get the normal website. Profile addresses end in `/` (`/performer/<id>/`, from `src/utils/paths.js`) because Render only serves a folder's `index.html` for that form; without the `/` it falls back to the general page. They're refreshed on every deploy, so an artist who joins or changes their banner shows the general SunăBine preview until the next deploy. Profiles have a "Distribuie" button: the phone's share menu, or copying the link on computers.
- The public address defaults to `https://sunabine.onrender.com`; with its own domain, set `VITE_SITE_URL` on the Render static site and update the image address in `index.html`.

### Traction stats

A private page, `/stats` ("Cifrele SunăBine"), shows the numbers investors ask about, counted from the database with no visitor tracking (`perform-hub-backend-main/utils/stats.js`, `GET /api/stats`):

- totals: artists (and how many have a photo or upcoming free dates), clients, booking requests, upcoming confirmed events
- how requests turn out: answered, confirmed, declined, still waiting, withdrawn; answer rate, confirmation rate and median time to answer (bookings record `answeredAt` from December 2026)
- new artists, clients and requests per week for the last 12 weeks (Moldova time, weeks starting Monday)
- artists by city and genre, and the event types requested

Only accounts whose email is in the backend's `ADMIN_EMAILS` (comma-separated) can load it; for them the dashboard shows a link, and `/api/auth/me` returns `isAdmin: true`.

### Deleting an account

People delete their own account from the dashboard (Profil → Șterge contul), confirming with their password (`perform-hub-backend-main/utils/deleteAccount.js`):

- It's refused (`409 ACTIVE_BOOKINGS`) while they have confirmed bookings still to come; those are canceled first, or the account is deleted after they've happened.
- Requests still waiting for an answer are withdrawn (a client's are canceled, a performer's declined), and the other side is emailed.
- In bookings they made as a client, their name, contact details, place and messages are replaced with placeholders (`clientAccountDeleted: true`); performers keep the date and type of event in their history.
- The account is deleted, which ends every login, and a confirmation email is sent.
- Photos and videos stay stored at Cloudinary, unlinked; deleting them there needs Cloudinary's secret key on the server.

### Emails

Booking and account events send emails (in Romanian) through [Resend](https://resend.com). The texts are in `perform-hub-backend-main/emails/` (`bookingEmails.js`, `accountEmails.js`, sharing `layout.js`); who gets booking emails is in `emails/notifyBooking.js`.

| Event | Email |
|---|---|
| A client sends a request | the performer gets the request; the client gets a "request sent" note |
| The performer confirms | the client gets the performer's phone and email |
| The performer declines | the client, with a link to artists free that day |
| The client cancels | the performer |
| The performer cancels | the client, with the reason |
| Someone asks for a password reset | the account owner, with a single-use link valid 60 minutes |
| A password is changed | the account owner, so they notice if it wasn't them |

Emails go out after the response, so a slow or failed email never blocks a booking (failures are logged). Without `RESEND_API_KEY` nothing is sent: when the website runs on `localhost` the whole email is printed to the backend's console (so you can follow a password reset link while developing); anywhere else it's only noted. Until SunăBine has its own domain, the sender is Resend's test address, which **only delivers to the Resend account's own email**; after adding a domain in Resend, set `EMAIL_FROM` (e.g. `SunăBine <rezervari@your-domain.md>`) and emails reach everyone. `npm run emails:preview` writes every email with sample data to `email-previews/` to check how they look.

### Languages

The website is in Romanian and Russian; the RO | RU switch is in the header (a single button on phones). The choice is remembered on that browser; a first-time visitor whose browser is set to Russian gets Russian. Emails are still Romanian only.

The Romanian text stays in the components and is itself the key: `t("Caută")` shows "Caută" in Romanian and the entry for `"Caută"` in `perform-hub-main/src/i18n/ru.js` in Russian. Texts with a number ("5 artiști" / "5 артистов") use named keys (`count.…`) with each grammatical form in `ro.js` and `ru.js`. `npm run lint` (and so every GitHub check) fails if a text has no Russian, or if a translation lost a `{{placeholder}}`. When changing a Romanian text, change its key in `ru.js` too. What artists and clients write themselves (names, descriptions, addresses) isn't translated. The privacy policy and terms are Romanian only for now; in Russian they say so at the top.

### Privacy policy and terms

The website has a privacy policy (`/privacy`) and terms (`/terms`) in Romanian, linked from the footer and the sign-up form. They describe what the code actually does (data collected, who sees it, the booking and cancellation rules, providers and where they store data), so update them when that changes. Who runs SunăBine (name, IDNO, address, contact email) goes in `perform-hub-main/src/config/legal.js`; until it's filled in, the pages show highlighted "de completat" blanks. Both documents are drafts to be checked by a lawyer.

## Security

- **Security headers** via [helmet](https://helmetjs.github.io/); the server doesn't advertise that it runs Express.
- **Limits on repeated requests** (`perform-hub-backend-main/middleware/rateLimits.js`), answered with `429 TOO_MANY_REQUESTS` and a `Retry-After` header:
  - 10 wrong passwords per account in 15 minutes (successful logins don't count), and 50 per IP;
  - 10 sign-ups per IP per hour;
  - 20 booking requests per user per hour;
  - 300 API requests per IP per minute overall.
  
  Visitors are told apart by the `CF-Connecting-IP` header that Cloudflare (in front of Render) sets, or by the connection's address when there's no Cloudflare.
- **No default login secret:** `JWT_SECRET` must be set, and the server warns when it's shorter than 32 characters.
- **Password reset:** links carry 32 random bytes; only their SHA-256 hash is stored, they work once and for 60 minutes, and asking for a new one cancels the old. The token sits after `#` in the link, so it never reaches a server's logs, and the page removes it from the address bar. "Forgot password" answers the same whether or not an account exists, before looking it up. At most 3 reset emails per address and 10 per IP an hour.
- **Changing the password signs out everywhere:** logins issued before the account's last password change are refused.
- **Logs without personal data:** errors are logged through `utils/log.js`, which masks email addresses and phone numbers.

## Deployment (Render)

The app runs as two Render services from this repository, both auto-deploying from `main`.

**Backend — Web Service**
- Root directory: `perform-hub-backend-main`
- Build command: `npm install`
- Start command: `npm start`
- Environment: `MONGODB_URI`, `JWT_SECRET` (required, 32+ random characters), `CLIENT_URL` (the frontend's URL, e.g. `https://sunabine.onrender.com`; also used for links in emails), `NODE_ENV=production`, `RESEND_API_KEY` (emails; optional), `EMAIL_FROM` (once there's a domain) and `ADMIN_EMAILS` (who can open `/stats`)

**Frontend — Static Site**
- Root directory: `perform-hub-main`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment: `VITE_API_URL` (the backend's URL), `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`
- **Redirects/Rewrites:** add a rule with source `/*`, destination `/index.html`, action **Rewrite**. Without it, opening or refreshing any page other than the home page shows "Not Found".

`VITE_*` variables are baked in at build time, so redeploy the static site after changing them.

**MongoDB Atlas:** under *Network Access*, allow connections from Render (for example `0.0.0.0/0`, since Render's free instances don't have fixed IPs).

**Free instance note:** Render's free web services sleep after inactivity, so the first request after a while can take up to about a minute. If the database connection fails while the server is starting, the backend keeps retrying every 5 seconds until it connects.
