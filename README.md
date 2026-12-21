# TradePilot

Trading journal website and app: trade log, daily journal, P&L calendar, analytics, multiple accounts, CSV import/export.

- `/` is the public website
- `/app` is the journal workspace

The database tables and demo data are created automatically the first time the site loads. The only setting you need is `DATABASE_URL`.

---

## Get a public link (Render, free, about 5 minutes)

1. Put this project in a GitHub repository (download/export it from the builder, then upload it at github.com → **New repository**).
2. Create a free account at **https://render.com** and connect GitHub.
3. In Render, click **New +** → **Blueprint** and pick your repository.
4. Render reads `render.yaml` and creates:
   - **tradepilot**: the website
   - **tradepilot-db**: a PostgreSQL database, already connected
5. Click **Apply** and wait for the build to finish.
6. Your public link appears at the top of the **tradepilot** service, for example `https://tradepilot.onrender.com`.

Notes:
- On Render's free plan the site sleeps after about 15 minutes without visitors. The first visit after that takes 30–60 seconds to wake it up.
- Render's free database expires after a period of time (see Render's pricing page). Upgrade it if you want to keep your data permanently.

### Error: "yaml: control characters are not allowed"

The `render.yaml` file was saved with the wrong encoding, usually by Windows Notepad ("Unicode" / UTF-16) or PowerShell `>`. Fix:

1. In your GitHub repository, open `render.yaml`, click the **trash icon**, and commit the deletion.
2. Click **Add file** → **Create new file**, name it `render.yaml`, paste the contents below **as plain text**, and commit. GitHub's editor saves files as UTF-8, which works.

```yaml
services:
  - type: web
    name: tradepilot
    runtime: node
    plan: free
    buildCommand: npm install && npm run build
    startCommand: npm run start
    healthCheckPath: /api/health
    envVars:
      - key: NODE_VERSION
        value: "22"
      - key: DATABASE_URL
        fromDatabase:
          name: tradepilot-db
          property: connectionString

databases:
  - name: tradepilot-db
    plan: free
    databaseName: tradepilot
    user: tradepilot
```

3. In Render, open the Blueprint and click **Manual Sync** (or create the Blueprint again).

### Option B: deploy on Render without render.yaml

1. Delete `render.yaml` from the repository, or ignore it.
2. **New +** → **PostgreSQL** → name it `tradepilot-db`, plan **Free** → **Create Database**. When it's ready, copy the **Internal Database URL**.
3. **New +** → **Web Service** → choose your repository, then set:
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
   - **Instance Type:** Free
4. Under **Environment Variables**, add:
   - `DATABASE_URL` = the Internal Database URL you copied
   - `NODE_VERSION` = `22`
5. Click **Create Web Service**. Your public link appears at the top when the build finishes.

## Other hosts

Any host that runs Node.js works (Railway, Vercel, Fly.io, a VPS). Create a PostgreSQL database (Railway, Neon, or Supabase), then set:

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME
```

Hosted databases such as Neon or Supabase usually need `?sslmode=require` at the end of the URL.

Build command: `npm install && npm run build`. Start command: `npm run start`.

## Run on your own PC

Requires Node.js 20+ and PostgreSQL.

```bash
npm install
# put your database URL in .env:  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
npm run build
npm run start
```

Open http://localhost:3000.

## Install as a desktop app / pin to the taskbar

Open your TradePilot link in Microsoft Edge or Google Chrome:

- **Edge:** **⋯** → **Apps** → **Install TradePilot**
- **Chrome:** the install icon in the address bar, or **⋮** → **Cast, save, and share** → **Install page as app**

When TradePilot opens in its own window, right-click its taskbar icon and choose **Pin to taskbar**.
