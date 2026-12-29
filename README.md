# Agmoo — Mobile Accessories Store

A full-stack e-commerce website for **mobile accessories** (charging cables,
adapters, earbuds, handsfree, power banks). Built with **Next.js (App Router)**,
**plain JavaScript**, and **MySQL** (via **Prisma**). Storefront, API, and admin
live in one Next.js project.

## Tech Stack

- **Next.js 16** (App Router, Route Handlers, Proxy)
- **React 19** — plain JavaScript, no TypeScript
- **Prisma ORM** + **MySQL**
- **Tailwind CSS v4**
- **bcryptjs** + **jsonwebtoken** for admin sessions

## Getting Started

### 1. Prerequisites

- Node.js 20+
- A running MySQL server with a database named `agmoo`

### 2. Configure environment

Copy `.env.example` to `.env` (or use the local `.env` already in the project):

```
DATABASE_URL="mysql://root:@127.0.0.1:3306/agmoo"
JWT_SECRET="change-this-in-production"
AUTH_SECRET="change-this-in-production"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_SEED_EMAIL="admin@agmoo.com"
ADMIN_SEED_PASSWORD="Admin@123"
ADMIN_NOTIFY_EMAIL="admin@agmoo.com"
SMTP_HOST="uk1.mycloudhostingpanel.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="hello@agmoo.com"
SMTP_PASS=""
SMTP_FROM="Agmoo <hello@agmoo.com>"
```

Fill in `SMTP_PASS` for `hello@agmoo.com`. Verification codes, order receipts, and warranty bills are sent from that address. If SMTP is empty, orders still work and sign-up skips email verification (local dev).

### 3. Install, migrate, seed

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and
[http://localhost:3000/admin/login](http://localhost:3000/admin/login).

**Default admin login:** `admin@agmoo.com` / `Admin@123`

### Git: build before push

Run a production build before you push (catches broken deploys early):

```bash
npm run prepush
```

**Optional — enforce on every `git push` (one-time per clone):**

```bash
git config core.hooksPath .githooks
```

On Windows, use Git Bash or any Git client that runs Unix hooks; the hook runs `npm run build` (~1 min).

## Flow

Customer → Products → Cart (localStorage) → Checkout (COD) → stock decremented
in a transaction → emails → admin dashboard.

Guest checkout only. Cancelling an order restores stock.

## cPanel deploy (same pattern as Plugo)

Full reusable guide: [docs/deployment-cpanel-nextjs-mysql.md](docs/deployment-cpanel-nextjs-mysql.md).

Keep **two folders**. Do not put the Next app in `public_html`.

| Role | Path |
| --- | --- |
| Application root (Node / GitHub upload) | `/home/YOURUSER/agmoo` |
| Domain document root (leave this) | `/home/YOURUSER/public_html` |
| Application URL | your domain (`/`) |

**Setup Node.js App:** Node 20, Production, application root `/home/YOURUSER/agmoo`, Application URL = your domain, startup file = **`server.js`**. CloudLinux writes Passenger into `public_html/.htaccess` and sets `PORT`.

GitHub **Deploy to cPanel** (`push` to `main` or `backup`): `npm ci` → `prisma generate` → `next build` → upload to `CPANEL_APP_PATH` → write `.env` → restart. No `npm ci` on the server. No table create on deploy — import dumps yourself.

Secrets: `CPANEL_HOST`, `CPANEL_USERNAME`, `CPANEL_PORT` (`22`), `CPANEL_SSH_KEY`, `CPANEL_SSH_PASSPHRASE` if needed, `CPANEL_APP_PATH` = `/home/YOURUSER/agmoo`, `CPANEL_NODEVENV`, `ENV_DATABASE_URL`, `ENV_AUTH_SECRET`, `ENV_NEXT_PUBLIC_SITE_URL`. Optional SMTP secrets. No `CPANEL_PASSWORD`.

`ENV_AUTH_SECRET` is written as `JWT_SECRET`. If Save/Restart says lock, wait. WordPress in `public_html` will break `/_next/` assets.

Manual pack (optional): `./scripts/cpanel-pack.sh` → upload `agmoo-cpanel.tar.gz`.

## Module docs

What each part of the site does lives in [`docs/modules/`](docs/modules/). To request a change, open the matching file and write under **Requested changes**. The agent reads that file and implements from it.
