# Deploy password-protected app to Vercel

## 1. Deploy

- Push this project to a **GitHub** repo (if you haven’t already).
- Go to [vercel.com](https://vercel.com) and sign in with GitHub.
- Click **Add New → Project**, import your repo, then **Deploy** (Vercel will detect Vite).

## 2. Set the password

- In Vercel: open your project → **Settings** → **Environment Variables**.
- Add:
  - **Name:** `VITE_APP_PASSWORD`
  - **Value:** the password you want visitors to use (e.g. `mySecretPass123`)
- Choose **Production** (and Preview if you want), then **Save**.
- Redeploy: **Deployments** → ⋮ on the latest deployment → **Redeploy**.

## 3. Share

- Share your Vercel URL (e.g. `https://your-project.vercel.app`).
- Visitors will see a lock screen and must enter the password you set; access is remembered for the browser session.

---

**Local dev:** If you don’t set `VITE_APP_PASSWORD`, the default password is `segment`. To use a custom password locally, create a `.env` file with `VITE_APP_PASSWORD=your-password`.
