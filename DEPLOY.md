# Deploy TradePilot for free — step by step

You only need a web browser and a free GitHub account. You do **not** need to install anything on your PC.

The app creates its own database tables and demo data on the first visit. The only thing the host needs is a `DATABASE_URL`.

---

## First: get the code zip

1. In the code workspace, open the file **`public/tradepilot-github.zip`**.
2. Download it (right-click → Download, or use the file's download icon) and unzip it on your computer.
3. It contains `src`, `public`, `package.json`, `package-lock.json`, `render.yaml`, and this guide. It deliberately does **not** contain `node_modules` or `.env`.

---

## Option 1 — Render (easiest, everything in one place)

Render reads `render.yaml` and creates the website **and** the database for you.

### A. Put the code on GitHub

1. Go to <https://github.com/signup> and create a free account (skip if you already have one).
2. Go to <https://github.com/new>.
3. **Repository name:** `tradepilot` (or any name). Keep **Public** selected. Click **Create repository**.
4. On the next page, click the **uploading an existing file** link.
5. Open the unzipped `tradepilot-github` folder and drag **all of its contents** (the files and folders inside, not the outer folder) into the GitHub upload box.
6. Wait for every file to finish uploading, then click **Commit changes**.

### B. Create the free Render services

1. Go to <https://render.com/signup> and choose **Get started for free**; sign up with your GitHub account.
2. In the Render dashboard, click **New +** (top-right) → **Blueprint**.
3. Under **Connect a repository**, find `tradepilot` and click **Connect**.
   - If GitHub asks for permission, choose **All repositories** or select `tradepilot`, then approve.
4. Render shows the resources it found in `render.yaml`: a web service `tradepilot` and a database `tradepilot-db`.
5. Click **Apply** (or **Create Resources**).
6. Wait about 3–6 minutes. Render builds the app and creates the database. The first deploy shows "Deploying" then **Live**.
7. Click the `tradepilot` web service. Your public link is at the top, like:

   ```
   https://tradepilot-xxxx.onrender.com
   ```

8. Open that link. The TradePilot website appears. Add **`/app`** to the end for the journal:

   ```
   https://tradepilot-xxxx.onrender.com/app
   ```

### Render free-tier facts (important)

- No credit card is required.
- The free website **sleeps after 15 minutes without visitors**. The first visit after that shows a loading screen for about a minute — this is normal.
- Render's free PostgreSQL database **expires 30 days after it is created**, and Render deletes it 14 days later unless you upgrade it (~$6/month). For a permanent free database, use **Option 2 (Vercel + Neon)** or move to Neon and update `DATABASE_URL` in Render.

### If Render shows "yaml: control characters are not allowed"

The `render.yaml` in this zip is clean UTF-8. The error usually appears when the file was re-saved with Windows Notepad ("Unicode"/UTF-16) or PowerShell. Fix it in GitHub:

1. Open `render.yaml` in your GitHub repo, click the trash icon, commit the deletion.
2. **Add file → Create new file**, name it `render.yaml`, and paste the contents of the `render.yaml` from the zip using GitHub's editor.
3. Commit, then in Render open the Blueprint and click **Manual Sync**.

Or skip `render.yaml` completely: **New + → PostgreSQL** (free), copy its **Internal Database URL**, then **New + → Web Service** with Build Command `npm install && npm run build`, Start Command `npm run start`, Free plan, and environment variable `DATABASE_URL` set to that URL.

---

## Option 2 — Vercel (website) + Neon (permanent free database)

This keeps your database on a free tier that does not expire on a 30-day timer. Vercel hosts the Next.js app; Neon hosts PostgreSQL.

### A. Upload the code to GitHub

Follow **Option 1 → A** above to create the GitHub repository from the zip.

### B. Create a free Neon database

1. Go to <https://neon.com> → **Sign up** (you can continue with GitHub). No credit card.
2. Click **Create project**. Name it `tradepilot`, choose the region closest to you, then click **Create**.
3. On the project dashboard, find the **Connect** / connection string box.
4. Make sure **Connection pooling** (the `-pooler` host) is selected, then copy the connection string. It looks like:

   ```
   postgresql://USER:PASSWORD@ep-cool-name-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   ```

   Keep this string secret — it is the key to your database.

### C. Deploy to Vercel

1. Go to <https://vercel.com/signup> and choose **Continue with GitHub**. Pick the free **Hobby** plan.
2. Click **Add New… → Project**.
3. Find your `tradepilot` repository and click **Import**.
4. Vercel auto-detects Next.js. Do **not** click Deploy yet — open **Environment Variables**.
5. Add:
   - **Name:** `DATABASE_URL`
   - **Value:** paste the Neon pooled connection string from step B.
6. Click **Deploy**. Wait 1–3 minutes.
7. Vercel gives you a public link like `https://tradepilot-xxxx.vercel.app`. Open `/app` for the journal.

The app creates all tables and demo data automatically on the first visit.

### Updating later

Whenever you change files, push/upload the new version to GitHub; Render and Vercel rebuild automatically.

---

## Put TradePilot on your Windows taskbar

Once you have your public `https://` link:

- **Microsoft Edge:** open the site → **⋯** → **Apps** → **Install TradePilot**. Then right-click the new taskbar icon → **Pin to taskbar**.
- **Google Chrome:** open the site → click the install icon in the address bar (or **⋮ → Cast, save and share → Install page as app**). When it opens in its own window, right-click its taskbar icon → **Pin to taskbar**.

---

## Troubleshooting

- **The `e2b.app` preview link shows 403 / "Unable to resume sandbox":** that link is the private builder preview, not a public website. It only works inside this code workspace. Use Option 1 or 2 for a real link.
- **Build fails with "DATABASE_URL is required":** make sure the environment variable is set on the host (Render Blueprint sets it automatically; on Vercel you add it before deploy). The app itself builds without a database, but the host build logs may still warn — runtime is what matters.
- **The site loads but shows a database error:** double-check `DATABASE_URL`. For Neon/Supabase use the **pooled** string including `?sslmode=require`.
- **First load is slow on Render:** the free web service is waking from sleep; wait up to a minute and refresh.
- **You want your own data instead of demo trades:** delete the demo rows in the app, or point `DATABASE_URL` at a fresh empty database — the schema and seed run automatically.
