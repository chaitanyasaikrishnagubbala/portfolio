# GitHub-Based Portfolio CMS Setup Guide

Your portfolio is now powered by a **frontend-only React + Vite** app reading live data from [`frontend/public/data/portfolio.json`](./frontend/public/data/portfolio.json) (served at `/data/portfolio.json`).

No Firebase project, no Spring Boot server, and **zero GitHub tokens or admin passwords in frontend code**.

---

## Architecture Flow

```text
Admin (/admin)
  └─ POST /api/portfolio/update  (Vercel Serverless Function + HttpOnly cookie)
       └─ GitHub REST API workflow_dispatch  (uses server-side GITHUB_DISPATCH_TOKEN)
            └─ .github/workflows/update-portfolio.yml
                 ├─ .github/scripts/validate-portfolio.mjs  (strict schema & URL checks)
                 └─ commits ONLY frontend/public/data/portfolio.json to main
                      └─ Vercel auto-deploys https://portfolio-cmg6.vercel.app
```

---

## 1. Repository GitHub Actions Permissions

1. Open `https://github.com/chaitanyasaikrishnagubbala/portfolio` → **Settings → Actions → General**.
2. Under **Workflow permissions**, confirm **Read and write permissions** is allowed (the workflow itself explicitly restricts `validate-only` to `contents: read` and `validate-and-commit` to `contents: write`).

## 2. Create a Fine-Grained GitHub Token (Minimal Scope)

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Repository access:** Select *Only select repositories* → `chaitanyasaikrishnagubbala/portfolio`.
3. **Repository permissions:**
   - **Actions:** `Read and write` *(required to trigger `workflow_dispatch`)*
   - **Metadata:** `Read-only` *(auto-selected)*
   - *(Everything else: No access! The workflow commits via GitHub's built-in `GITHUB_TOKEN`, so your PAT does NOT even need Contents write.)*
4. Copy the generated token.

## 3. Configure Server-Side Environment Variables on Vercel

In Vercel → **Portfolio Project → Settings → Environment Variables** (add to **Production**):

| Variable | Description |
|---|---|
| `ADMIN_USERNAME` | Your chosen admin username |
| `ADMIN_PASSWORD` | Your strong admin password *(or use `ADMIN_PASSWORD_HASH` below)* |
| `SESSION_SECRET` | Random 64-character secret for signing `HttpOnly` cookies |
| `GITHUB_DISPATCH_TOKEN` | Fine-grained GitHub token from Step 2 |

> **Never** prefix these with `VITE_`. Vite only bundles variables starting with `VITE_`, keeping these 100% server-side.

Remove the old `VITE_API_BASE_URL` and any `VITE_FIREBASE_*` variables if present.

### Optional: Generate a `scrypt` password hash instead of plain `ADMIN_PASSWORD`

```bash
node -e "const c=require('crypto'),s=c.randomBytes(16).toString('hex'),h=c.scryptSync(process.argv[1],s,64).toString('hex');console.log(s+':'+h)" "YourStrongPassword"
```

Store the output as `ADMIN_PASSWORD_HASH` on Vercel and remove `ADMIN_PASSWORD`.

### Generate a `SESSION_SECRET`

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 4. Redeploy Vercel

1. Confirm your Vercel project **Root Directory** is `frontend` (so `frontend/api/*.js` deploys as serverless functions at `/api/*` and `frontend/public/data/portfolio.json` is served at `/data/portfolio.json`).
2. Push changes to `main` or trigger a **Redeploy** in Vercel after adding the environment variables.

## 5. Edit & Publish Workflow

1. Visit `https://portfolio-cmg6.vercel.app/admin`.
2. Log in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
3. Edit profile, summary, social links, skills, projects, certifications, education, achievements, opportunities, or custom sections.
4. Click **Publish to GitHub** in the top bar.
5. GitHub Actions validates the JSON, commits `frontend/public/data/portfolio.json` to `main`, and Vercel automatically builds and publishes the updated site within ~1 minute.

> **Offline / Local Fallback:** You can always click **JSON** to download `portfolio.json` or **Copy** to paste it directly into GitHub's web editor (`frontend/public/data/portfolio.json`).
