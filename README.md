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
- **Savings / Debt:** projected balances, ahead or behind plan, monthly interest, and payoff tracking.
- **Setup:** income, categories, savings accounts and spending groups. It also has backup, restore and CSV export.

Data is stored in the browser (`localStorage`) on each device. Nothing is sent to a server. Statement files are read in the browser; the PDF reader (pdf.js) loads from cdn.jsdelivr.net the first time it's used.

> Browser storage can be cleared, isn't shared between devices, and Safari may delete it after 7 days without a visit. Use **Setup → Back up** regularly. A synced database (e.g. Supabase) is the planned next step.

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
