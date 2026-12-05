# Cayo Budgets (2027)

A friendly yearly budget app, plus a matching Excel template and a printable paper planner.

## What's here

| Path | What it is |
|---|---|
| `index.html`, `head.js`, `app.js` | The web app (no framework) |
| `vendor/pdfjs/` | pdf.js 6.2.108 (Apache-2.0), served from this site |
| *(build)* `vendor/tesseract/` | tesseract.js 5.1.1 + core + English data (Apache-2.0), copied from npm at build time for on-device screenshot reading |
| `tools/build-site.mjs`, `package.json` | Netlify build: copies the app + supabase-js 2.45.4 from npm into `dist/` |
| `netlify.toml` | Netlify build settings and security headers |
| `templates/2027 Budget Template.xlsx` | Blank Excel template with all formulas and pie charts |
| `templates/2027 Budget Planner (printable).pdf` | 45-page paper planner with hand-calculation instructions |
| `tools/` | Python scripts that generate the two templates |
| `tests/sample-statements/` | Made-up statements (PDF and CSV) for testing the importer |

## The app

The app has these tabs:

- **Dashboard:** month picker, money in / spent / saved / left over, spending by group, and 3 pie charts.
- **Transactions:** add entries by hand, or **import a bank statement** (PDF or CSV). Categories are guessed and the app learns from your corrections. Duplicates and transfers or card payments are flagged.
- **Monthly / Annual:** budgeted vs actual for every line. Lines that are over budget show in red.
- **Savings / Debt:** projected balances and ahead/behind plan. Debts show in view mode with **Edit / Save**. Payments in a Debt-group category (e.g. Credit Card Payment) can be linked to a debt on the Transactions tab, either automatically when the description names the debt or by picking it. Linked payments dated after the debt's "balance as of" date lower its balance. The payoff date is calculated (not editable) from the balance now and the minimum payment, so logging extra payments pulls it earlier. Status: Ahead / On track / Behind compares payments logged with minimums due since the balance date; Off track means the minimum doesn't cover interest.
- **Setup:** income, categories, savings accounts and spending groups. It also has backup, restore and CSV export.

### Accounts and sync (Supabase)

- Sign in with **Google** or an email link (or 6-digit code). Google needs the provider switched on in Supabase (Authentication → Sign In / Providers → Google) with a Google Cloud OAuth client whose redirect URI is `https://etstlrbcsodcvsfshafr.supabase.co/auth/v1/callback`. Each person's budget is stored in the Supabase table `public.budgets`, one row per user per year. Row-level security means people can only read or change their own row.
- Every change autosaves; the header shows **☁ Saved**. Other devices pick up changes when the app is reopened.
- Signing in for the first time uploads whatever was already in that browser. If both the account and the device have different budgets, the app asks which to keep.
- **Use without an account** keeps everything in that browser only (`localStorage`).
- The key in `index.html` is Supabase's public *anon* key, which is meant to be in browser code. Never put the `service_role`/secret key in this repo.
- Statement files are read in the browser and never uploaded. The PDF reader (pdf.js) and the Supabase client load from cdn.jsdelivr.net.

**Supabase settings to keep in step with the live URL:** Authentication → URL Configuration → *Site URL* and *Redirect URLs* must include the Netlify address.

## Deploy to Netlify

- **Git:** in Netlify choose *Add new project → Import an existing project* and pick this repo. The build command (`npm run build`) and publish folder (`dist`) come from `netlify.toml`.
- **Drag and drop:** run `npm install && npm run build`, then drag the `dist` folder onto https://app.netlify.com/drop.

## Rebuild the templates

```bash
pip install openpyxl reportlab
python tools/build_excel_template.py      # writes templates/2027 Budget Template.xlsx
python tools/build_printable_planner.py   # writes templates/2027 Budget Planner (printable).pdf
```

The planner script uses the DejaVu Sans fonts (`/usr/share/fonts/truetype/dejavu/`). Change the paths at the top of the script if your fonts live elsewhere. The Excel file is saved without cached formula values, so Excel recalculates it when opened.

## Security

- **No third-party code at runtime.** pdf.js lives in `vendor/`, and supabase-js is copied from npm at an exact version during the Netlify build. Both are served from the app's own domain.
- **Content-Security-Policy** (in `netlify.toml`): scripts only from this site, no inline or eval'd code, network calls only to this app's Supabase project. The page can't be framed. HSTS, nosniff and a locked-down Permissions-Policy are also set.
- **Screenshot imports** use on-device text recognition (Tesseract in a Web Worker, single-block mode). Dark screenshots are inverted first, date headers like "Today" and "Mon, Nov 24" are understood, balance and account lines are skipped, and rows repeated across overlapping screenshots are removed. The CSP allows `'wasm-unsafe-eval'` only so this WebAssembly engine can run.
- **Statement imports** are read in the browser and never uploaded. The file is released as soon as it's read, and runs of 6+ digits in descriptions (account, card, routing and ID numbers) are masked to `••••1234` before anything is shown or saved.
- **Data access:** row-level security means each signed-in person can only read or write their own `budgets` row.
- To update a library, change the version in `package.json` / `tools/build-site.mjs` (supabase-js) or replace the files in `vendor/pdfjs/` (pdf.js).
