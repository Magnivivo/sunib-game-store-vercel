# Free Deployment Guide — Vercel (FE) + Wasmer Edge (BE) + Neon (DB)

All three platforms offer free tiers with **no credit card required** for personal/student projects.

---

## 0. Before Pushing to Your Friend's Repo
Confirm that local secret files are **not** staged:
```bash
git status
```
Ensure `backend/.env` and `frontend/.env.local` do **not** appear in `git status`.

---

## 1. Database — Neon PostgreSQL (Already Live)
- Your Neon database (`neondb`) already contains the schema, triggers, `email_verification`, and `user_session` tables.
- Keep your `DATABASE_URL` ready for Step 2.

---

## 2. Backend (`backend/`) — Deploy on Wasmer Edge (Free, No Card)

1. Create a free account at https://wasmer.io (sign in with GitHub — no credit card required).
2. Update the placeholder username in:
   - `backend/app.yaml` (`owner: <your-wasmer-username>`)
   - `backend/wasmer.toml` (`name = "<your-wasmer-username>/sunib-game-store-api"`)
3. Build the TypeScript backend so `backend/dist/index.js` exists:
   ```bash
   cd backend
   npm install --include=dev
   npm run build
   ```
4. Deploy via **Wasmer CLI** (from `backend/`):
   ```bash
   wasmer login
   wasmer deploy
   ```
   *(Or connect your friend's GitHub repository in the Wasmer Dashboard, set Root Directory to `backend`, Build Command `npm install --include=dev && npm run build`, Start Command `npm start`.)*
5. In **Wasmer Dashboard → Your App → Settings → Environment Variables / Secrets**, add:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(your Neon PostgreSQL URL)*
   - `JWT_SECRET` = *(strong 32+ char random string)*
   - `JWT_EXPIRES_IN` = `7d`
   - `CORS_ORIGIN` = `*` *(replace with your Vercel URL in Step 4)*
   - `SMTP_FROM` = `Sunib Game Store <your-verified-brevo-sender@example.com>`
   - **Recommended on Edge:** `BREVO_API_KEY` = *(your Brevo REST API key — sends OTP over HTTPS port 443 even if SMTP port 587 is blocked on Edge)*
   - *(Fallback if using SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`)*
6. Verify your live backend URL:
   ```text
   https://<your-wasmer-app>.wasmer.app/api/health
   ```
   Expected response: `{"success":true,...}`.

---

## 3. Frontend (`frontend/`) — Deploy on Vercel (Free, No Card)

1. Go to https://vercel.com and sign in with **GitHub** (no credit card required).
2. Click **Add New → Project** and import your friend's GitHub repository.
3. Under **Configure Project**:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** click **Edit** and select `frontend`
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL` = `https://<your-wasmer-app>.wasmer.app/api`
5. Click **Deploy**. Vercel builds Next.js automatically and provides your HTTPS URL (e.g., `https://sunib-game-store.vercel.app`).

---

## 4. Final CORS Lock-Down
1. Return to **Wasmer Dashboard → Your App → Environment Variables**.
2. Change `CORS_ORIGIN` from `*` to your exact Vercel URL (no trailing slash):
   ```text
   https://sunib-game-store.vercel.app
   ```
3. Redeploy/restart the app so CORS accepts only your frontend domain.

---

## Notes
- **Stateless Edge Sessions:** Active login and per-session 2FA states are persisted in Neon's `user_session` table, so Wasmer Edge cold starts and multi-isolate routing never drop active sessions.
- **Fallback Host:** If Wasmer Edge restricts outbound TCP port `5432` to external Neon on your region/plan, the exact same `backend/` folder deploys with zero changes on **Render Free Web Service** (`Root Directory: backend`, `Build Command: npm install --include=dev && npm run build`, `Start Command: npm start`, no credit card required).
