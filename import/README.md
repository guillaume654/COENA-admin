# COENA Import — wine list to COENA import file

Web app at **import.coena.fr**. A venue signs in with its COENA account, drops its wine list or cellar inventory
as it is (Excel, Numbers, ODS, CSV, text, PDF or photo), checks the result in an editable table and downloads the
COENA import file: the 53 columns of the template *FRA - Importation d'une liste de vins-v3.xlsx*, both header
rows included, as CSV (UTF-8, `;` or `,`) or `.xlsx`.

Lives in the `import/` folder of the COENA Reserve repository and is deployed as a **second Amplify app** from the
same repository. It shares nothing at run time with COENA Reserve; the sign-in code is a trimmed copy of Reserve's.

## How it works

| Step | Where | What |
|---|---|---|
| Sign-in | `src/app/actions/auth.ts`, `src/lib/auth/` | Checks the COENA login with the backend (`POST /auth`, `GET /account/me`), then keeps only the login and venue name in an encrypted httpOnly cookie for 12 hours. Backend tokens are not kept. |
| Read the file | `src/components/Importer.tsx` (browser) | Spreadsheets are read with SheetJS and cut into pieces of 15 rows, each sent with the sheet's first 3 rows so the columns can be understood. PDFs are split into single pages (pdf-lib). Photos are downscaled to 2000 px. |
| Structure | `src/app/api/structurer/route.ts`, `src/lib/structurer.ts` | One call to Claude (`claude-opus-5-5`, low effort) per piece, with a JSON schema the answer must follow: country, region, appellation, "Producer – Cuvée", vintage, category 0–4, formats (300/150/75/50/37.5 cl) with purchase price, sale price and stock, glass price, organic/biodynamic/natural, and a "to check" note. Non-wine lines (spirits, titles, totals) come back separately. |
| Time limit | same | Amplify cuts server requests at about 30 s. The route gives up at 27 s with a 504, and the browser then splits the piece in two and retries (down to 3 rows). 4 pieces run in parallel. |
| Review and export | `src/components/Importer.tsx`, `src/lib/coena-format.ts` | Formats of the same wine are merged into one row; probable duplicates are flagged. Every cell can be edited before download. |

The normalisation rules (region names, where the cru level goes, the "domaine" field) are in `SYSTEM` in
`src/lib/structurer.ts`. Change them there if COENA should group wines differently.

## Run locally

```bash
cd import
npm install
cp .env.example .env.local   # then fill in the three values
npm run dev                  # http://localhost:3001
```

## Deploy on AWS Amplify (second app, ~15 minutes)

Same AWS account and region as COENA Reserve (**Europe (Ireland) eu-west-1**). Nothing in COENA Reserve changes.

### 1. Create the app
1. AWS console → **AWS Amplify** → **Create new app** → **GitHub** → **Next**.
2. Repository **`COENA-admin`**, branch **`claude/coena-import`** (switch to `main` once merged).
3. Tick **"My app is a monorepo"** and enter the folder **`import`**.
4. App settings: name `coena-import`. Amplify should read **`import/amplify.yml`** and detect **Next.js - SSR**.
   If it shows another build spec, click **Edit** and paste the content of `import/amplify.yml`.
5. Service role: **Create and use a new service role**.
6. **Advanced settings → Environment variables** (section 2), then **Save and deploy** (3–5 minutes).
7. Open the `https://<branch>.<app-id>.amplifyapp.com` link: you should land on the COENA **Connexion** page.

### 2. Environment variables

| Name | Value |
|---|---|
| `AMPLIFY_MONOREPO_APP_ROOT` | `import` (Amplify usually adds it itself in step 3; check it's there) |
| `COENA_API_URL` | Same as COENA Reserve: `https://d31rof6cupw1bf.cloudfront.net` (production) |
| `SESSION_SECRET` | 64 random characters (`openssl rand -hex 32`), **different from Reserve's** |
| `ANTHROPIC_API_KEY` | Anthropic API key, created at console.anthropic.com → API keys. Ideally a key for this app only, with a monthly spend limit set in the Anthropic console. |

After changing a variable, **redeploy** (Hosting → the branch → **Redeploy this version**): `amplify.yml` writes
them to `.env.production` at build time. None of them reaches the browser.

### 3. Domain `import.coena.fr` (DNS at IONOS)
1. Amplify (the `coena-import` app): **Hosting → Custom domains → Add domain** → `coena.fr` → keep only the
   subdomain **`import`** (untick the root domain and `www`).
2. Add the **two CNAME records** Amplify shows (certificate validation + `import`) at IONOS:
   **Domains & SSL → coena.fr → DNS → Add record → CNAME**.
3. Wait for *Available* (minutes to a few hours). The website, email and `reserve.coena.fr` are not affected.

### 4. Check after the first deploy
1. Signed out, any page redirects to **/login**.
2. A real COENA account signs in; a wrong password is refused.
3. Drop a real wine list: the progress bar advances, lines appear, the CSV downloads.
4. **Hosting → Monitoring**: no 5xx. If many pieces end in "Trop long", lower `ROWS_PER_PIECE` in `Importer.tsx`.
   Server logs (one line per piece, with login, number of wines and duration) are in CloudWatch.

## Cost
- Amplify: a few dollars a month at this volume, like Reserve.
- Claude: roughly a few cents per 15-row piece, so a 200-line list costs some tens of cents. Every call
  needs a signed-in COENA account; set a monthly limit on the Anthropic key to cap the worst case.

## Known limits
- A PDF page that is mostly high-resolution images can exceed the 4.5 MB per-piece limit: export the PDF in
  "web" quality. A dense page or photo that needs more than ~27 s cannot be split further and is reported as failed.
- `.docx` is not read: save it as PDF first.
- SheetJS is the npm build `0.18.5` (the newer builds are only on SheetJS's own CDN). It only parses files the
  user chose, in their own browser.
