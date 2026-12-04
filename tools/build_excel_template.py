import datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import PieChart, BarChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.series import DataPoint
from openpyxl.chart.shapes import GraphicalProperties
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, DataBarRule, FormulaRule
from openpyxl.utils import get_column_letter as L

YEAR = 2027
FONT = "Arial"
# playful palette
TEAL, CORAL, SUN, LAV, MINT, PINK, SKY, PEACH, PLUM, SAGE = (
    "2EC4B6", "FF6B6B", "FFD166", "9B8AFB", "06D6A0", "F78FB3", "4EA8DE", "FFA987", "7B2CBF", "90BE6D")
PIE_COLORS = [TEAL, CORAL, SUN, LAV, MINT, PINK, SKY, PEACH, PLUM, SAGE, "F4A261", "8D99AE"]
INK = "2B2D42"
INPUT_FILL = PatternFill("solid", fgColor="FFF6CC")
CREAM = PatternFill("solid", fgColor="FFFBF2")
thin = Side(style="thin", color="E5E1DA")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
MONEY = '$#,##0;[Red]-$#,##0;"–"'
MONEY2 = '$#,##0.00;[Red]-$#,##0.00;"–"'
PCT = '0%;[Red]-0%;"–"'

def f(bold=False, size=10, color=INK, italic=False):
    return Font(name=FONT, bold=bold, size=size, color=color, italic=italic)

def fill(c):
    return PatternFill("solid", fgColor=c)

def title(ws, text, sub=None, width_cols=8):
    ws["A1"] = text
    ws["A1"].font = f(True, 18, PLUM)
    ws.row_dimensions[1].height = 30
    if sub:
        ws["A2"] = sub
        ws["A2"].font = f(False, 10, "6C757D", italic=True)
    ws.sheet_view.showGridLines = False

def header(ws, row, col, labels, color=TEAL):
    for i, lab in enumerate(labels):
        c = ws.cell(row, col + i, lab)
        c.font = f(True, 10, "FFFFFF")
        c.fill = fill(color)
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = BOX
    ws.row_dimensions[row].height = 30

def inp(c, fmt=None):
    c.font = f(color="0000FF")
    c.fill = INPUT_FILL
    c.border = BOX
    if fmt: c.number_format = fmt

def calc(c, fmt=None, bold=False):
    c.font = f(bold)
    c.border = BOX
    if fmt: c.number_format = fmt

def total_row(ws, row, c1, c2, color=SUN):
    for c in range(c1, c2 + 1):
        cell = ws.cell(row, c)
        cell.fill = fill(color)
        cell.font = f(True)
        cell.border = BOX

def pie(title_text, data_ref, cats_ref, n, w=13, h=8.5, hole=False):
    ch = PieChart()
    ch.title = title_text
    ch.add_data(data_ref, titles_from_data=False)
    ch.set_categories(cats_ref)
    s = ch.series[0]
    for i in range(n):
        pt = DataPoint(idx=i)
        pt.graphicalProperties.solidFill = PIE_COLORS[i % len(PIE_COLORS)]
        pt.graphicalProperties.line.solidFill = "FFFFFF"
        s.dPt.append(pt)
    s.dLbls = DataLabelList()
    s.dLbls.showPercent = True
    s.dLbls.showVal = False
    s.dLbls.showCatName = False
    s.dLbls.showSerName = False
    s.dLbls.showLeaderLines = True
    s.dLbls.showLegendKey = False
    ch.legend.position = "r"
    ch.legend.overlay = False
    ch.title.overlay = False
    ch.roundedCorners = False
    ch.width, ch.height = w, h
    return ch

wb = Workbook()

# ------------------------------------------------------------------ SETUP
su = wb.active
su.title = "Setup"
title(su, "⚙️ Budget Setup", "Edit the yellow cells. Everything else updates on its own.")
months = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
su["A4"], su["B4"] = "Budget Year", YEAR
su["A5"], su["B5"] = "Tracking Start Month", "January"
su["C5"] = "=MATCH(B5,$H$2:$H$13,0)"
su["D5"] = "← month # (auto). Savings balances project from this month forward."
for a in ("A4", "A5"): su[a].font = f(True)
inp(su["B4"], "0"); inp(su["B5"]); calc(su["C5"], "0")
su["D5"].font = f(size=9, color="6C757D", italic=True)

su["H1"], su["J1"], su["L1"] = "Months", "All Categories (auto)", "Groups"
for a in ("H1", "J1", "L1"): su[a].font = f(True, 10, PLUM)
for i, m in enumerate(months):
    su.cell(2 + i, 8, m).font = f()

su["A7"] = "💰 INCOME (monthly, take-home)"
su["A7"].font = f(True, 12, TEAL)
header(su, 8, 1, ["Income Source", "Monthly Amount", "Next Month Prediction"])
income = [("Paycheck (net)", None), ("Side Income", None), (None, None), (None, None), (None, None)]
for i, (n, v) in enumerate(income):
    r = 9 + i
    su.cell(r, 1, n); inp(su.cell(r, 1))
    su.cell(r, 2, v); inp(su.cell(r, 2), MONEY2)
    su.cell(r, 3, None); inp(su.cell(r, 3), MONEY2)

su["A15"] = "🛒 EXPENSE CATEGORIES"
su["A15"].font = f(True, 12, CORAL)
header(su, 16, 1, ["Category", "Group", "Monthly Budget", "Next Month Prediction"], CORAL)
expenses = [
    ("Rent / Mortgage", "Housing", 1800), ("Home / Renters Insurance", "Housing", 0),
    ("Electric", "Utilities", 200), ("Water / Sewer", "Utilities", 0),
    ("Internet", "Utilities", 65), ("Phone", "Utilities", 70),
    ("Groceries", "Food", 600), ("Dining Out", "Food", 0),
    ("Car Payment", "Transportation", 0), ("Gas / Fuel", "Transportation", 250),
    ("Auto Insurance", "Transportation", 115.17), ("Health Insurance", "Health", 0),
    ("Medical / Pharmacy", "Health", 0), ("Gym", "Health", 0),
    ("Pets", "Personal", 100), ("Personal Care", "Personal", 0),
    ("Subscriptions", "Entertainment", 100), ("Entertainment", "Entertainment", 0),
    ("Credit Card Payment", "Debt", 2458), ("Gifts / Donations", "Giving", 0),
    ("Miscellaneous", "Other", 350), ("Household Supplies", "Other", 100),
    ("Education", "Other", 0), ("Pet Insurance", "Personal", 55),
]
EXP_N = 30  # rows 17..46
for i in range(EXP_N):
    r = 17 + i
    n, g, v = expenses[i] if i < len(expenses) else (None, None, None)
    v = None
    su.cell(r, 1, n); inp(su.cell(r, 1))
    su.cell(r, 2, g); inp(su.cell(r, 2))
    su.cell(r, 3, v); inp(su.cell(r, 3), MONEY2)
    inp(su.cell(r, 4), MONEY2)
su.cell(47, 1, "Total Expenses"); su.cell(47, 3, "=SUM(C17:C46)"); su.cell(47, 4, "=SUM(D17:D46)")
total_row(su, 47, 1, 4); su["C47"].number_format = MONEY2; su["D47"].number_format = MONEY2

su["A48"] = "🐷 SAVINGS & INVESTMENT ACCOUNTS"
su["A48"].font = f(True, 12, LAV)
header(su, 49, 1, ["Account", "Current Balance (on Jan 1)", "Monthly Contribution (Budgeted)", "Expected Annual Return (optional)"], LAV)
savings = [("Emergency Fund", None, None, None), ("401(k)", None, None, None),
           ("Roth IRA", None, None, None), ("Brokerage", None, None, None), (None, None, None, None), (None, None, None, None)]
for i, (n, b, c, rr) in enumerate(savings):
    r = 50 + i
    su.cell(r, 1, n); inp(su.cell(r, 1))
    su.cell(r, 2, b); inp(su.cell(r, 2), MONEY2)
    su.cell(r, 3, c); inp(su.cell(r, 3), MONEY2)
    su.cell(r, 4, rr); inp(su.cell(r, 4), "0.0%")
su["A56"] = "Total"; su["B56"] = "=SUM(B50:B55)"; su["C56"] = "=SUM(C50:C55)"
total_row(su, 56, 1, 4); su["B56"].number_format = MONEY2; su["C56"].number_format = MONEY2
su["A58"] = ("Enter each account's real balance on Jan 1. "
             "Return is compounded monthly; leave 0% to ignore growth.")
su["A58"].font = f(size=9, color="6C757D", italic=True)

groups = ["Housing", "Utilities", "Food", "Transportation", "Health", "Personal",
          "Entertainment", "Debt", "Giving", "Other"]
for i in range(15):
    c = su.cell(2 + i, 12, groups[i] if i < len(groups) else None)
    inp(c)
# combined category list J2:J42 (income 5, expenses 30, savings 6)
src = [f"A{r}" for r in range(9, 14)] + [f"A{r}" for r in range(17, 47)] + [f"A{r}" for r in range(50, 56)]
for i, a in enumerate(src):
    su.cell(2 + i, 10, f'=IF({a}="","",{a})').font = f(color="6C757D")
for col, w in zip("ABCDEFGHIJKL", [30, 18, 20, 20, 3, 3, 3, 12, 3, 26, 3, 16]):
    su.column_dimensions[col].width = w
dv = DataValidation(type="list", formula1="$H$2:$H$13", allow_blank=False); su.add_data_validation(dv); dv.add("B5")
dv = DataValidation(type="list", formula1="$L$2:$L$16", allow_blank=True); su.add_data_validation(dv); dv.add("B17:B46")
su.freeze_panes = "A4"

# ------------------------------------------------------------------ TRANSACTIONS
tr = wb.create_sheet("Transactions")
title(tr, "🧾 Transactions", "Log every paycheck, expense and savings deposit. Amounts are positive. Pick the category from the dropdown. Gray columns fill in automatically.")
header(tr, 4, 1, ["Date", "Description", "Category", "Amount", "Type (auto)", "Month (auto)", "Year (auto)", "Group (auto)"], PLUM)
LAST = 1004
samples = []
gray = fill("F1F3F5")
for r in range(5, LAST + 1):
    i = r - 5
    if i < len(samples):
        d, desc, cat, amt = samples[i]
        tr.cell(r, 1, d); tr.cell(r, 2, desc); tr.cell(r, 3, cat); tr.cell(r, 4, amt)
    for c, fmt in ((1, "mm/dd/yyyy"), (2, None), (3, None), (4, MONEY2)):
        cell = tr.cell(r, c); cell.font = f(color="0000FF"); cell.border = BOX
        if fmt: cell.number_format = fmt
    tr.cell(r, 5, f'=IF(C{r}="","",IF(COUNTIF(Setup!$A$9:$A$13,C{r})>0,"Income",IF(COUNTIF(Setup!$A$50:$A$55,C{r})>0,"Savings",IF(COUNTIF(Setup!$A$17:$A$46,C{r})>0,"Expense","⚠ Check category"))))')
    tr.cell(r, 6, f'=IF(A{r}="","",MONTH(A{r}))')
    tr.cell(r, 7, f'=IF(A{r}="","",YEAR(A{r}))')
    tr.cell(r, 8, f'=IF(C{r}="","",IFERROR(INDEX(Setup!$B$17:$B$46,MATCH(C{r},Setup!$A$17:$A$46,0)),""))')
    for c in range(5, 9):
        cell = tr.cell(r, c); cell.font = f(color="6C757D"); cell.fill = gray; cell.border = BOX
dv = DataValidation(type="list", formula1="Setup!$J$2:$J$42", allow_blank=True)
tr.add_data_validation(dv); dv.add(f"C5:C{LAST}")
for col, w in zip("ABCDEFGH", [13, 34, 26, 13, 14, 11, 10, 16]):
    tr.column_dimensions[col].width = w
tr.freeze_panes = "A5"
tr.conditional_formatting.add(f"E5:E{LAST}", FormulaRule(formula=['LEFT(E5,1)="⚠"'], font=Font(name=FONT, color="C1121F", bold=True)))

TD = f"Transactions!$D$5:$D${LAST}"; TC = f"Transactions!$C$5:$C${LAST}"; TE = f"Transactions!$E$5:$E${LAST}"
TF = f"Transactions!$F$5:$F${LAST}"; TG = f"Transactions!$G$5:$G${LAST}"; TH = f"Transactions!$H$5:$H${LAST}"
YR = "Setup!$B$4"

# ------------------------------------------------------------------ DASHBOARD
db = wb.create_sheet("Dashboard", 0)
title(db, f"💸 My {YEAR} Money Dashboard", "Pick a month below — the tiles, table and charts all update.")
db["B3"] = "📅 Month ▸"; db["B3"].font = f(True, 11, PLUM)
db["C3"] = "January"; inp(db["C3"]); db["C3"].font = f(True, 11, "0000FF")
db["D3"] = "=MATCH(C3,Setup!$H$2:$H$13,0)"; db["D3"].font = f(color="FFFFFF")  # hidden helper
db["E3"] = '="Year "&Setup!$B$4'; db["E3"].font = f(True, 11, PLUM)
dv = DataValidation(type="list", formula1="Setup!$H$2:$H$13", allow_blank=False); db.add_data_validation(dv); dv.add("C3")
M = "$D$3"

tiles = [
    ("B", "💰 Money In", f'=SUMIFS({TD},{TE},"Income",{TF},{M},{TG},{YR})', "=SUM(Setup!$B$9:$B$13)", TEAL),
    ("D", "🛒 Spent", f'=SUMIFS({TD},{TE},"Expense",{TF},{M},{TG},{YR})', "=Setup!$C$47", CORAL),
    ("F", "🐷 Saved", f'=SUMIFS({TD},{TE},"Savings",{TF},{M},{TG},{YR})', "=Setup!$C$56", LAV),
    ("H", "✨ Left Over", "=B6-D6-F6", "=B7-D7-F7", MINT),
]
for col, lab, actual, plan, color in tiles:
    c2 = L(db[col + "1"].column + 1)
    for r in (5, 6, 7):
        db.merge_cells(f"{col}{r}:{c2}{r}")
    db[f"{col}5"] = lab
    db[f"{col}5"].font = f(True, 11, "FFFFFF"); db[f"{col}5"].fill = fill(color)
    db[f"{col}6"] = actual
    db[f"{col}6"].font = f(True, 20, color); db[f"{col}6"].number_format = MONEY
    db[f"{col}7"] = plan
    db[f"{col}7"].font = f(False, 9, "6C757D", italic=True)
    db[f"{col}7"].number_format = '"planned: "$#,##0;"planned: "-$#,##0;"planned: $0"'
    for r in (5, 6, 7):
        db[f"{col}{r}"].alignment = Alignment(horizontal="center", vertical="center")
        for cc in (col, c2):
            db[f"{cc}{r}"].border = Border(left=Side("thin", color=color), right=Side("thin", color=color),
                                           top=Side("thin", color=color) if r == 5 else None,
                                           bottom=Side("thin", color=color) if r == 7 else None)
    db.row_dimensions[6].height = 34
db.merge_cells("B9:I9")
db["B9"] = ('=IF(B6=0,"👋 No paychecks logged for "&C3&" yet — add them on the Transactions tab!",'
            'IF(H6>=0,"🎉 You\'re in the green for "&C3&" — nice work!","😬 You\'ve spent more than came in this month. Check the red rows below."))')
db["B9"].font = f(True, 11, PLUM); db["B9"].alignment = Alignment(horizontal="center")
db["B9"].fill = fill("F3EFFF")

header(db, 11, 2, ["Spending Group", "Planned / Month", "Spent This Month", "Left to Spend", "% Used"], PLUM)
for i in range(10):
    r = 12 + i
    db.cell(r, 2, f'=IF(Setup!L{2+i}="","",Setup!L{2+i})')
    db.cell(r, 3, f'=IF(B{r}="",0,SUMIFS(Setup!$C$17:$C$46,Setup!$B$17:$B$46,B{r}))')
    db.cell(r, 4, f'=IF(B{r}="",0,SUMIFS({TD},{TH},B{r},{TF},{M},{TG},{YR}))')
    db.cell(r, 5, f'=C{r}-D{r}')
    db.cell(r, 6, f'=IF(C{r}=0,IF(D{r}>0,1,0),D{r}/C{r})')
    calc(db.cell(r, 2)); db.cell(r, 2).font = f(True)
    for c, fmt in ((3, MONEY), (4, MONEY), (5, MONEY), (6, PCT)):
        calc(db.cell(r, c), fmt)
    if i % 2:
        for c in range(2, 7): db.cell(r, c).fill = CREAM
db["B22"] = "Total"; db["C22"] = "=SUM(C12:C21)"; db["D22"] = "=SUM(D12:D21)"; db["E22"] = "=SUM(E12:E21)"
db["F22"] = "=IF(C22=0,0,D22/C22)"
total_row(db, 22, 2, 6)
for a, fmt in (("C22", MONEY), ("D22", MONEY), ("E22", MONEY), ("F22", PCT)): db[a].number_format = fmt
db.conditional_formatting.add("F12:F21", DataBarRule(start_type="num", start_value=0, end_type="num", end_value=1, color=TEAL))
db.conditional_formatting.add("B12:F21", FormulaRule(formula=["$D12>$C12"], fill=fill("FFE3E3"), font=Font(name=FONT, color="C1121F")))
db.conditional_formatting.add("H6", CellIsRule(operator="lessThan", formula=["0"], font=Font(name=FONT, bold=True, size=20, color="C1121F")))

db["B24"] = "🍰 How my paycheck is planned"; db["B24"].font = f(True, 12, PLUM)
header(db, 25, 2, ["Slice", "Planned / Month"], PLUM)
split = [("Bills & spending", "=Setup!$C$47"), ("Savings & investing", "=Setup!$C$56"),
         ("Extra breathing room", "=MAX(0,SUM(Setup!$B$9:$B$13)-Setup!$C$47-Setup!$C$56)")]
for i, (n, fm) in enumerate(split):
    r = 26 + i
    db.cell(r, 2, n); calc(db.cell(r, 2)); db.cell(r, 3, fm); calc(db.cell(r, 3), MONEY)
db["B29"] = '=IF(SUM(Setup!$B$9:$B$13)-Setup!$C$47-Setup!$C$56<0,"⚠ Your plan spends more than you earn by "&TEXT(Setup!$C$47+Setup!$C$56-SUM(Setup!$B$9:$B$13),"$#,##0")&"/month","")'
db["B29"].font = f(True, 9, "C1121F")

for col, w in zip("ABCDEFGHI", [2, 22, 15, 16, 15, 12, 3, 14, 14]):
    db.column_dimensions[col].width = w

ch = pie("Where I PLAN to spend (per month)", Reference(db, min_col=3, min_row=12, max_row=21),
         Reference(db, min_col=2, min_row=12, max_row=21), 10)
db.add_chart(ch, "K3")
ch = pie("Where my money ACTUALLY went this month", Reference(db, min_col=4, min_row=12, max_row=21),
         Reference(db, min_col=2, min_row=12, max_row=21), 10)
db.add_chart(ch, "K21")
ch = pie("My paycheck split", Reference(db, min_col=3, min_row=26, max_row=28),
         Reference(db, min_col=2, min_row=26, max_row=28), 3, w=12, h=7.5)
ch.series[0].dPt[0].graphicalProperties.solidFill = CORAL
ch.series[0].dPt[1].graphicalProperties.solidFill = LAV
ch.series[0].dPt[2].graphicalProperties.solidFill = MINT
db.add_chart(ch, "B31")

# ------------------------------------------------------------------ MONTHLY BUDGET
mb = wb.create_sheet("Monthly Budget", 1)
title(mb, "📆 Monthly Budget vs Actual", "Pick a month to see planned vs real for every line.")
mb["A3"] = "Select Month ▸"; mb["A3"].font = f(True, 11, PLUM)
mb["B3"] = "January"; inp(mb["B3"]); mb["B3"].font = f(True, 11, "0000FF")
mb["C3"] = "Year"; mb["C3"].font = f(True)
mb["D3"] = "=Setup!$B$4"; mb["D3"].font = f(True)
mb["F3"] = "=MATCH(B3,Setup!$H$2:$H$13,0)"; mb["F3"].font = f(color="FFFFFF")
dv = DataValidation(type="list", formula1="Setup!$H$2:$H$13", allow_blank=False); mb.add_data_validation(dv); dv.add("B3")
MM = "$F$3"
def sumcat(cell):
    return f'SUMIFS({TD},{TC},{cell},{TF},{MM},{TG},{YR})'

header(mb, 5, 1, ["Summary", "Budgeted", "Actual", "Difference (+ = good)"], TEAL)
summ = [("💰 Income", "=B18", "=C18", "=C6-B6"), ("🛒 Expenses", "=C51", "=D51", "=B7-C7"),
        ("🐷 Savings & Investments", "=B60", "=C60", "=C8-B8"),
        ("✨ Left Over", "=B6-B7-B8", "=C6-C7-C8", "=C9-B9")]
for i, row in enumerate(summ):
    r = 6 + i
    for c, v in enumerate(row, 1):
        mb.cell(r, c, v); calc(mb.cell(r, c), MONEY if c > 1 else None, bold=(c == 1))
total_row(mb, 9, 1, 4, MINT)
for c in "BCD": mb[f"{c}9"].number_format = MONEY
mb["A10"] = "Difference: income & savings above budget, or expenses under budget, show as positive."
mb["A10"].font = f(size=9, color="6C757D", italic=True)

header(mb, 12, 1, ["Income Source", "Budgeted", "Actual", "Difference"], TEAL)
for i in range(5):
    r = 13 + i; s = 9 + i
    mb.cell(r, 1, f'=IF(Setup!A{s}="","",Setup!A{s})')
    mb.cell(r, 2, f'=IF(A{r}="","",Setup!B{s})')
    mb.cell(r, 3, f'=IF(A{r}="","",{sumcat(f"A{r}")})')
    mb.cell(r, 4, f'=IF(A{r}="","",C{r}-B{r})')
    for c in range(1, 5): calc(mb.cell(r, c), MONEY2 if c > 1 else None)
mb["A18"] = "Total Income"
for c in "BCD": mb[f"{c}18"] = f"=SUM({c}13:{c}17)"
total_row(mb, 18, 1, 4)
for c in "BCD": mb[f"{c}18"].number_format = MONEY2

header(mb, 20, 1, ["Expense Category", "Group", "Budgeted", "Actual", "Remaining", "% Used"], CORAL)
for i in range(EXP_N):
    r = 21 + i; s = 17 + i
    mb.cell(r, 1, f'=IF(Setup!A{s}="","",Setup!A{s})')
    mb.cell(r, 2, f'=IF(A{r}="","",IF(Setup!B{s}="","",Setup!B{s}))')
    mb.cell(r, 3, f'=IF(A{r}="","",Setup!C{s})')
    mb.cell(r, 4, f'=IF(A{r}="","",{sumcat(f"A{r}")})')
    mb.cell(r, 5, f'=IF(A{r}="","",C{r}-D{r})')
    mb.cell(r, 6, f'=IF(OR(A{r}="",N(C{r})=0),"",D{r}/C{r})')
    for c, fmt in ((1, None), (2, None), (3, MONEY2), (4, MONEY2), (5, MONEY2), (6, PCT)):
        calc(mb.cell(r, c), fmt)
mb["A51"] = "Total Expenses"
for c in "CDE": mb[f"{c}51"] = f"=SUM({c}21:{c}50)"
mb["F51"] = '=IF(C51=0,"",D51/C51)'
total_row(mb, 51, 1, 6)
for c in "CDE": mb[f"{c}51"].number_format = MONEY2
mb["F51"].number_format = PCT
mb.conditional_formatting.add("F21:F50", DataBarRule(start_type="num", start_value=0, end_type="num", end_value=1, color=CORAL))
mb.conditional_formatting.add("A21:F50", FormulaRule(formula=['AND($A21<>"",N($D21)>N($C21))'], fill=fill("FFE3E3"), font=Font(name=FONT, color="C1121F")))

header(mb, 53, 1, ["Savings / Investment", "Budgeted", "Actual", "Difference"], LAV)
for i in range(6):
    r = 54 + i; s = 50 + i
    mb.cell(r, 1, f'=IF(Setup!A{s}="","",Setup!A{s})')
    mb.cell(r, 2, f'=IF(A{r}="","",Setup!C{s})')
    mb.cell(r, 3, f'=IF(A{r}="","",{sumcat(f"A{r}")})')
    mb.cell(r, 4, f'=IF(A{r}="","",C{r}-B{r})')
    for c in range(1, 5): calc(mb.cell(r, c), MONEY2 if c > 1 else None)
mb["A60"] = "Total Savings"
for c in "BCD": mb[f"{c}60"] = f"=SUM({c}54:{c}59)"
total_row(mb, 60, 1, 4)
for c in "BCD": mb[f"{c}60"].number_format = MONEY2

# group helper for chart
header(mb, 63, 8, ["Group", "Budgeted", "Actual"], PLUM)
for i in range(10):
    r = 64 + i
    mb.cell(r, 8, f'=IF(Setup!L{2+i}="","",Setup!L{2+i})')
    mb.cell(r, 9, f'=IF(H{r}="",0,SUMIFS($C$21:$C$50,$B$21:$B$50,H{r}))')
    mb.cell(r, 10, f'=IF(H{r}="",0,SUMIFS($D$21:$D$50,$B$21:$B$50,H{r}))')
    calc(mb.cell(r, 8)); calc(mb.cell(r, 9), MONEY); calc(mb.cell(r, 10), MONEY)
ch = pie("This month's spending by group", Reference(mb, min_col=10, min_row=64, max_row=73),
         Reference(mb, min_col=8, min_row=64, max_row=73), 10)
mb.add_chart(ch, "H3")
bc = BarChart(); bc.type = "bar"; bc.title = "Budgeted vs Actual by group"
bc.add_data(Reference(mb, min_col=9, max_col=10, min_row=63, max_row=73), titles_from_data=True)
bc.set_categories(Reference(mb, min_col=8, min_row=64, max_row=73))
bc.series[0].graphicalProperties.solidFill = "CED4DA"; bc.series[1].graphicalProperties.solidFill = CORAL
bc.x_axis.delete = False; bc.y_axis.delete = False; bc.y_axis.numFmt = "$#,##0"; bc.y_axis.majorGridlines = None
bc.x_axis.scaling.orientation = "maxMin"
bc.legend.position = "b"; bc.legend.overlay = False; bc.title.overlay = False; bc.roundedCorners = False
bc.width, bc.height = 14, 8
mb.add_chart(bc, "H20")
for col, w in zip("ABCDEFGHIJ", [30, 15, 14, 16, 13, 10, 3, 18, 13, 13]):
    mb.column_dimensions[col].width = w
mb.freeze_panes = "A4"

# ------------------------------------------------------------------ ANNUAL OVERVIEW
ao = wb.create_sheet("Annual Overview", 2)
title(ao, "🗓️ Annual Overview — Actuals by Month")
ao["A2"] = '="Year "&Setup!$B$4&"  ·  Budget column covers tracked months ("&Setup!$B$5&" – December)"'
ao["A2"].font = f(size=10, color="6C757D", italic=True)
mabbr = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
for i in range(12):
    ao.cell(3, 3 + i, i + 1).font = f(size=8, color="FFFFFF")
header(ao, 4, 1, ["Category", "Group"] + mabbr + ["Total Actual", "Budget (Tracked Months)", "Variance (+ = good)"], TEAL)

def ao_row(r, src_row, budget_col, kind, group=False):
    ao.cell(r, 1, f'=IF(Setup!A{src_row}="","",Setup!A{src_row})')
    if group: ao.cell(r, 2, f'=IF(A{r}="","",IF(Setup!B{src_row}="","",Setup!B{src_row}))')
    for m in range(12):
        c = 3 + m; cl = L(c)
        ao.cell(r, c, f'=IF($A{r}="","",SUMIFS({TD},{TC},$A{r},{TF},{cl}$3,{TG},{YR}))')
    ao.cell(r, 15, f'=IF(A{r}="","",SUM(C{r}:N{r}))')
    ao.cell(r, 16, f'=IF(A{r}="","",Setup!{budget_col}{src_row}*(13-Setup!$C$5))')
    ao.cell(r, 17, f'=IF(A{r}="","",P{r}-O{r})' if kind == "exp" else f'=IF(A{r}="","",O{r}-P{r})')
    for c in range(1, 18):
        calc(ao.cell(r, c), MONEY if c > 2 else None)

def section(r, text, color):
    ao.cell(r, 1, text).font = f(True, 11, color)

section(5, "💰 INCOME", TEAL)
for i in range(5): ao_row(6 + i, 9 + i, "B", "inc")
ao["A11"] = "Total Income"
for c in range(3, 18): ao.cell(11, c, f"=SUM({L(c)}6:{L(c)}10)").number_format = MONEY
total_row(ao, 11, 1, 17)
section(13, "🛒 EXPENSES", CORAL)
for i in range(EXP_N): ao_row(14 + i, 17 + i, "C", "exp", group=True)
ao["A44"] = "Total Expenses"
for c in range(3, 18): ao.cell(44, c, f"=SUM({L(c)}14:{L(c)}43)").number_format = MONEY
total_row(ao, 44, 1, 17)
section(46, "🐷 SAVINGS", LAV)
for i in range(6): ao_row(47 + i, 50 + i, "C", "sav")
ao["A53"] = "Total Savings"
for c in range(3, 18): ao.cell(53, c, f"=SUM({L(c)}47:{L(c)}52)").number_format = MONEY
total_row(ao, 53, 1, 17)
ao["A55"] = "✨ NET LEFT OVER"; ao["B55"] = "Income − Exp − Sav"
for c in range(3, 17): ao.cell(55, c, f"={L(c)}11-{L(c)}44-{L(c)}53").number_format = MONEY
ao["Q55"] = "=O55-P55"; ao["Q55"].number_format = MONEY
total_row(ao, 55, 1, 17, MINT)
ao["A57"] = "Red-shaded month cells = spent more than that category's monthly budget."
ao["A57"].font = f(size=9, color="6C757D", italic=True)
ao.conditional_formatting.add("C14:N43", FormulaRule(formula=['AND($A14<>"",N(C14)>N(INDEX(Setup!$C$17:$C$46,ROW()-13)),N(C14)>0)'],
                                                     fill=fill("FFE3E3"), font=Font(name=FONT, color="C1121F")))
ao.conditional_formatting.add("Q6:Q55", CellIsRule(operator="lessThan", formula=["0"], font=Font(name=FONT, color="C1121F", bold=True)))
# group YTD helper + pie
header(ao, 4, 19, ["Group", "Spent So Far This Year"], PLUM)
for i in range(10):
    r = 5 + i
    ao.cell(r, 19, f'=IF(Setup!L{2+i}="","",Setup!L{2+i})')
    ao.cell(r, 20, f'=IF(S{r}="",0,SUMIFS($O$14:$O$43,$B$14:$B$43,S{r}))')
    calc(ao.cell(r, 19)); calc(ao.cell(r, 20), MONEY)
ch = pie("Year-to-date spending by group", Reference(ao, min_col=20, min_row=5, max_row=14),
         Reference(ao, min_col=19, min_row=5, max_row=14), 10)
ao.add_chart(ch, "S17")
ao.column_dimensions["A"].width = 26; ao.column_dimensions["B"].width = 14
for c in range(3, 15): ao.column_dimensions[L(c)].width = 10
for c, w in ((15, 13), (16, 14), (17, 13), (18, 3), (19, 16), (20, 14)): ao.column_dimensions[L(c)].width = w
ao.freeze_panes = "C5"

# ------------------------------------------------------------------ SAVINGS TRACKER
st = wb.create_sheet("Savings Tracker", 3)
title(st, "🐷 Savings & Investment Tracker")
st["A2"] = '="Projected month-end balances for "&Setup!$B$4&", starting "&Setup!$B$5&": prior balance × (1 + return/12) + monthly contribution"'
st["A2"].font = f(size=10, color="6C757D", italic=True)
for i in range(12): st.cell(4, 5 + i, i + 1).font = f(size=8, color="FFFFFF")
header(st, 5, 1, ["Account", "Current Balance", "Monthly Contribution", "Annual Return"] + mabbr +
       ["Projected Year-End", "Budgeted Contributions (Year)", "Actual Contributed", "Plan To Date",
        "Ahead / (Behind) Plan", "Est. Balance w/ Actual Contributions"], LAV)
for i in range(6):
    r = 6 + i; s = 50 + i
    st.cell(r, 1, f'=IF(Setup!A{s}="","",Setup!A{s})')
    st.cell(r, 2, f'=IF(A{r}="","",Setup!B{s})')
    st.cell(r, 3, f'=IF(A{r}="","",Setup!C{s})')
    st.cell(r, 4, f'=IF(A{r}="","",N(Setup!D{s}))')
    for m in range(12):
        c = 5 + m; cl = L(c)
        if m == 0:
            st.cell(r, c, f'=IF(OR($A{r}="",{cl}$4<Setup!$C$5),"",$B{r}*(1+$D{r}/12)+$C{r})')
        else:
            pl = L(c - 1)
            st.cell(r, c, f'=IF(OR($A{r}="",{cl}$4<Setup!$C$5),"",IF({cl}$4=Setup!$C$5,$B{r},{pl}{r})*(1+$D{r}/12)+$C{r})')
    st.cell(r, 17, f'=IF(A{r}="","",P{r})')
    st.cell(r, 18, f'=IF(A{r}="","",C{r}*(13-Setup!$C$5))')
    st.cell(r, 19, f'=IF(A{r}="","",SUMIFS({TD},{TC},A{r},{TG},{YR}))')
    st.cell(r, 20, f'=IF(A{r}="","",C{r}*MAX(0,MIN(12,IF(YEAR(TODAY())>Setup!$B$4,12,IF(YEAR(TODAY())<Setup!$B$4,0,MONTH(TODAY()))))-Setup!$C$5+1))')
    st.cell(r, 21, f'=IF(A{r}="","",S{r}-T{r})')
    st.cell(r, 22, f'=IF(A{r}="","",B{r}+S{r})')
    for c in range(1, 23):
        calc(st.cell(r, c), "0.0%" if c == 4 else (MONEY if c > 1 else None))
st["A12"] = "TOTAL"
for c in (2, 3) + tuple(range(17, 23)):
    st.cell(12, c, f"=SUM({L(c)}6:{L(c)}11)")
for c in range(5, 17):
    st.cell(12, c, f'=IF({L(c)}$4<Setup!$C$5,"",SUM({L(c)}6:{L(c)}11))')
total_row(st, 12, 1, 22, MINT)
for c in range(2, 23):
    if c != 4: st.cell(12, c).number_format = MONEY
st.conditional_formatting.add("U6:U12", CellIsRule(operator="lessThan", formula=["0"], font=Font(name=FONT, color="C1121F", bold=True)))
st["A14"] = "Plan To Date = budgeted contribution × months elapsed from the start month through the current month. Log contributions on Transactions using the account name as the category."
st["A15"] = "Est. Balance w/ Actual Contributions = current balance + actual contributions logged (excludes market returns)."
for a in ("A14", "A15"): st[a].font = f(size=9, color="6C757D", italic=True)
ch = pie("Where my savings live (projected year-end)", Reference(st, min_col=17, min_row=6, max_row=11),
         Reference(st, min_col=1, min_row=6, max_row=11), 6)
st.add_chart(ch, "A17")
st.column_dimensions["A"].width = 20
for c in range(2, 23): st.column_dimensions[L(c)].width = 12
st.freeze_panes = "B6"

# ------------------------------------------------------------------ DEBT TRACKER
dtk = wb.create_sheet("Debt Tracker", 4)
title(dtk, "🎯 Debt Tracker", "List each debt with its balance on Jan 1. Update balances as you pay them down.")
header(dtk, 4, 1, ["Debt", "Balance", "APR", "Minimum Payment", "Extra Payment", "Total Monthly Payment",
                   "Est. Monthly Interest", "Target Payoff Date"], CORAL)
debts = [(None,)*6]*10
for i, (n, b, a, mn, ex, pd) in enumerate(debts):
    r = 5 + i
    for c, v, fmt in ((1, n, None), (2, b, MONEY2), (3, a, "0.00%"), (4, mn, MONEY2), (5, ex, MONEY2), (8, pd, "mmm yyyy")):
        dtk.cell(r, c, v); inp(dtk.cell(r, c), fmt)
    dtk.cell(r, 6, f'=IF(A{r}="","",N(D{r})+N(E{r}))'); calc(dtk.cell(r, 6), MONEY2)
    dtk.cell(r, 7, f'=IF(A{r}="","",N(B{r})*N(C{r})/12)'); calc(dtk.cell(r, 7), MONEY2)
dtk["A15"] = "Total"
for c in "BDEFG": dtk[f"{c}15"] = f"=SUM({c}5:{c}14)"
total_row(dtk, 15, 1, 8)
for c in "BDEFG": dtk[f"{c}15"].number_format = MONEY2
dtk.conditional_formatting.add("C5:C14", CellIsRule(operator="greaterThan", formula=["0.07"], font=Font(name=FONT, color="C1121F", bold=True), fill=fill("FFE3E3")))
dtk["A17"] = "Est. Monthly Interest = Balance × APR ÷ 12. APRs above 7% turn red."
dtk["A17"].font = f(size=9, color="6C757D", italic=True)
dtk["A19"] = "🧭 Decision guide"; dtk["A19"].font = f(True, 12, PLUM)
guide = [("APR above 7%", "Prioritize principal reduction after any employer retirement match and essentials.", CORAL),
         ("APR 4%–7%", "Use a conscious split between debt payoff and investing; protect emergency cash first.", SUN),
         ("APR below 4%", "Investing can compete more credibly, but keep making payments and plan for job/cash-flow risk.", MINT)]
for i, (k, v, color) in enumerate(guide):
    r = 20 + i
    dtk.cell(r, 1, k).font = f(True); dtk.cell(r, 1).fill = fill(color)
    dtk.cell(r, 2, v).font = f()
ch = pie("Who I owe (balance share)", Reference(dtk, min_col=2, min_row=5, max_row=14),
         Reference(dtk, min_col=1, min_row=5, max_row=14), 10)
dtk.add_chart(ch, "J3")
for col, w in zip("ABCDEFGH", [18, 13, 9, 14, 13, 15, 14, 15]):
    dtk.column_dimensions[col].width = w

# ------------------------------------------------------------------ HOW TO USE
hu = wb.create_sheet("Start Here", 0)
title(hu, f"👋 Start Here — Your {YEAR} Budget")
rows = [
    ("Step 1 · ⚙️ Setup tab", TEAL, [
        "Budget year is set to 2027 and tracking starts in January.",
        "List your income sources and amounts, set a monthly budget for each expense category (rename or add categories as you like), and list your savings accounts.",
        "Enter your savings balances and debt balances as of Jan 1 (debts go on the Debt Tracker tab)."]),
    ("Step 2 · 🧾 Transactions tab", CORAL, [
        "Log every paycheck, expense and savings deposit: date, description, category (dropdown), amount.",
        "Enter amounts as positive numbers. Type, Month, Year and Group fill in on their own.",
        "Savings deposits: pick the account name as the category (e.g. 'Emergency Fund')."]),
    ("Step 3 · 📊 Look at your money", LAV, [
        "Dashboard: pick a month for the big-number tiles, the spending table and 3 pie charts.",
        "Monthly Budget: every single line, budgeted vs actual, plus a pie and bar chart by group.",
        "Annual Overview: every category by month, with a year-to-date pie.",
        "Savings Tracker and Debt Tracker each have their own pie too."]),
]
r = 3
for head, color, lines in rows:
    hu.cell(r, 1, head).font = f(True, 13, "FFFFFF"); hu.cell(r, 1).fill = fill(color)
    hu.row_dimensions[r].height = 22
    r += 1
    for ln in lines:
        hu.cell(r, 1, "•  " + ln).font = f(size=11)
        r += 1
    r += 1
hu.cell(r, 1, "🎨 Color key").font = f(True, 13, PLUM); r += 1
c = hu.cell(r, 1, "Blue text on yellow = type here"); inp(c); c.font = f(size=11, color="0000FF"); r += 1
hu.cell(r, 1, "Black text = automatic formula, don't type over it").font = f(size=11); r += 1
c = hu.cell(r, 1, "Red / pink shading = over budget or behind plan"); c.font = f(size=11, color="C1121F"); c.fill = fill("FFE3E3"); r += 1
hu.column_dimensions["A"].width = 110

wb.active = 1  # open on Dashboard
for ws in wb.worksheets:
    ws.page_setup.orientation = "landscape"
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
for ws in wb.worksheets:
    ws.sheet_properties.tabColor = {"Start Here": SUN, "Dashboard": PLUM, "Monthly Budget": TEAL,
                                     "Annual Overview": TEAL, "Savings Tracker": LAV, "Debt Tracker": CORAL,
                                     "Setup": "ADB5BD", "Transactions": PLUM}[ws.title]
areas = {"Start Here": "A1:A22", "Dashboard": "A1:S47", "Monthly Budget": "A1:Q73",
         "Annual Overview": "A1:AA57", "Savings Tracker": "A1:V35", "Debt Tracker": "A1:R23",
         "Setup": "A1:L58", "Transactions": "A1:H64"}
for n, a in areas.items():
    wb[n].print_area = a
wb["Transactions"].print_title_rows = "4:4"
wb.save("templates/2027 Budget Template.xlsx")
print(wb.sheetnames)
