# Feedbase

> Flat-priced customer feedback management — a simple, self-hosted alternative to Canny.

Feedbase lets you collect, organize, prioritize, and act on customer feedback. It ships as a single Node.js server with zero external dependencies beyond the runtime itself.

---

## Features

- **Feedback board** — Users submit, filter, and browse feedback by category (feature, improvement, bug).
- **Upvoting** — Session-based upvoting so you can gauge demand without requiring an account.
- **Roadmap** — Public roadmap page that groups feedback into Planned, In Progress, and Completed.
- **Admin dashboard** — Manage feedback statuses, respond to submissions, and view aggregate stats.
- **Google OAuth** — Sign in with Google; access control via `ADMIN_EMAILS` environment variable.
- **File-based storage** — All data is stored in a local `data/feedback.json` file. No database setup required.
- **Lightweight** — Built with Express. Vanilla JS frontend. No build step, no framework lock-in.

---

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 16 or later
- A Google OAuth 2.0 client (for admin login)

### Quick start

```bash
git clone https://github.com/your-org/feedbase.git
cd feedbase
npm install
cp .env.example .env
```

Edit `.env` and fill in your Google OAuth credentials:

```env
PORT=3100
SESSION_SECRET=generate-a-random-secret
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3100/api/auth/callback
ADMIN_EMAILS=admin@example.com
APP_URL=http://localhost:3100
```

Start the server:

```bash
npm start
```

Open [http://localhost:3100](http://localhost:3100).

---

## Configuration

All configuration is through environment variables:

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: `3100`) |
| `SESSION_SECRET` | Yes | Secret used to sign session cookies |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | Yes | OAuth callback URL |
| `ADMIN_EMAILS` | Yes | Comma-separated list of admin email addresses |
| `APP_URL` | No | Public URL of the instance (default: `http://localhost:3100`) |
| `NODE_ENV` | No | Set to `production` to enable secure cookies |

---

## API

### Public endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/feedback` | List all feedback (supports `?status=` filter) |
| `GET` | `/api/feedback/:id` | Get a single feedback item |
| `POST` | `/api/feedback` | Submit new feedback |
| `POST` | `/api/feedback/:id/upvote` | Upvote feedback (requires `x-session-id` header) |
| `GET` | `/api/roadmap` | Feedback grouped by roadmap status |

### Auth endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/auth/google` | Redirect to Google consent screen |
| `GET` | `/api/auth/callback` | OAuth callback |
| `GET` | `/api/auth/me` | Return current user (or 401) |
| `GET` | `/api/auth/logout` | Destroy session |

### Admin endpoints (requires admin session)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/stats` | Aggregate feedback statistics |
| `PUT` | `/api/admin/feedback/:id` | Update status or admin response |
| `DELETE` | `/api/admin/feedback/:id` | Delete a feedback item |

---

## Tech stack

- **Backend:** Node.js, Express
- **Auth:** Google OAuth 2.0
- **Storage:** JSON file (`data/feedback.json`)
- **Frontend:** Vanilla HTML, CSS, JavaScript

---

## Deployment

Feedbase is ready to deploy on platforms like Railway, Fly.io, Render, or any VPS. A `railway.json` is included for one-click deployment on Railway.

For production:

```bash
NODE_ENV=production npm start
```

Make sure your `APP_URL` matches the public URL of your instance and that your Google OAuth redirect URI is updated accordingly.

---

## License

MIT
