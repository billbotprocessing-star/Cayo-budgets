# Cayo Budgets (2027)

A friendly yearly budget app, plus a matching Excel template and a printable paper planner.

## What's here

| Path | What it is |
|---|---|
| `index.html` | The web app: one self-contained page with no build step |
| `netlify.toml` | Netlify settings (publishes the repo root) |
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

- **Git:** in Netlify choose *Add new project → Import an existing project*, pick this repo, and leave the build command empty. The publish directory comes from `netlify.toml`.
- **Drag and drop:** go to https://app.netlify.com/drop and drag the folder in.

## Rebuild the templates

```bash
pip install openpyxl reportlab
python tools/build_excel_template.py      # writes templates/2027 Budget Template.xlsx
python tools/build_printable_planner.py   # writes templates/2027 Budget Planner (printable).pdf
```

The planner script uses the DejaVu Sans fonts (`/usr/share/fonts/truetype/dejavu/`). Change the paths at the top of the script if your fonts live elsewhere. The Excel file is saved without cached formula values, so Excel recalculates it when opened.
