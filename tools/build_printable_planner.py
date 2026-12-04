import math
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.colors import HexColor, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("R", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("B", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("I", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Oblique.ttf"))

YEAR = 2027
TEAL, CORAL, SUN, LAV, MINT, PINK, SKY, PEACH, PLUM, SAGE = [HexColor("#" + h) for h in (
    "2EC4B6", "FF6B6B", "FFD166", "9B8AFB", "06D6A0", "F78FB3", "4EA8DE", "FFA987", "7B2CBF", "90BE6D")]
INK = HexColor("#2B2D42")
GRAY = HexColor("#6C757D")
LINE = HexColor("#CFCAC2")
CREAM = HexColor("#FFFBF2")
SOFT = {TEAL: HexColor("#E3F8F6"), CORAL: HexColor("#FFE9E9"), LAV: HexColor("#F0EDFF"),
        MINT: HexColor("#DFF9F1"), SUN: HexColor("#FFF5D6"), PLUM: HexColor("#F3EAFB")}
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
          "September", "October", "November", "December"]
MAB = [m[:3] for m in MONTHS]
GROUPS = ["Housing", "Utilities", "Food", "Transportation", "Health", "Personal",
          "Entertainment", "Debt", "Giving", "Other"]
EXPENSES = [("Rent / Mortgage", "Housing"), ("Home / Renters Insurance", "Housing"),
            ("Electric", "Utilities"), ("Water / Sewer", "Utilities"), ("Internet", "Utilities"),
            ("Phone", "Utilities"), ("Groceries", "Food"), ("Dining Out", "Food"),
            ("Car Payment", "Transportation"), ("Gas / Fuel", "Transportation"),
            ("Auto Insurance", "Transportation"), ("Health Insurance", "Health"),
            ("Medical / Pharmacy", "Health"), ("Gym", "Health"), ("Pets", "Personal"),
            ("Personal Care", "Personal"), ("Subscriptions", "Entertainment"),
            ("Entertainment", "Entertainment"), ("Credit Card Payment", "Debt"),
            ("Gifts / Donations", "Giving"), ("Miscellaneous", "Other"),
            ("Household Supplies", "Other"), ("Education", "Other"), ("Pet Insurance", "Personal")]
EXP_ROWS = EXPENSES + [("", "")] * 6  # 30 lines
SAVINGS = ["Emergency Fund", "401(k)", "Roth IRA", "Brokerage", "", ""]

c = canvas.Canvas("templates/2027 Budget Planner (printable).pdf", pagesize=letter)
c.setTitle(f"{YEAR} Budget Planner")
page_no = [0]


def text(x, y, s, font="R", size=9, color=INK, align="l"):
    c.setFont(font, size)
    c.setFillColor(color)
    if align == "c":
        c.drawCentredString(x, y, s)
    elif align == "r":
        c.drawRightString(x, y, s)
    else:
        c.drawString(x, y, s)


def wrap(s, font, size, width):
    words, lines, cur = s.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if pdfmetrics.stringWidth(t, font, size) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def para(x, y, s, width, font="R", size=9, color=INK, lead=None):
    lead = lead or size * 1.35
    for ln in wrap(s, font, size, width):
        text(x, y, ln, font, size, color)
        y -= lead
    return y


def new_page(orient="p"):
    if page_no[0]:
        c.showPage()
    page_no[0] += 1
    size = letter if orient == "p" else landscape(letter)
    c.setPageSize(size)
    W, H = size
    text(W / 2, 18, f"{YEAR} Budget Planner  ·  page {page_no[0]}", "R", 7, GRAY, "c")
    return W, H


def banner(W, H, title, sub=None, color=PLUM):
    c.setFillColor(color)
    c.rect(0, H - 62, W, 62, stroke=0, fill=1)
    text(36, H - 38, title, "B", 20, white)
    if sub:
        text(36, H - 54, sub, "R", 9, white)
    return H - 80


def section(x, y, label, color):
    c.setFillColor(color)
    y -= 8
    c.roundRect(x, y - 4, pdfmetrics.stringWidth(label, "B", 10) + 16, 17, 4, stroke=0, fill=1)
    text(x + 8, y + 1, label, "B", 10, white)
    return y - 10


def table(x, y, widths, headers, rows, color, row_h=15, total=None, font_size=8,
          shade_cols=(), first_bold=False):
    """rows: list of lists of strings (prefilled text). Returns bottom y."""
    W = sum(widths)
    maxl = max(len(wrap(h, "B", 7.5, w - 6) or [""]) for w, h in zip(widths, headers))
    hh = max(22, maxl * 9 + 8)
    c.setFillColor(color)
    c.rect(x, y - hh, W, hh, stroke=0, fill=1)
    cx = x
    for w, h in zip(widths, headers):
        lines = wrap(h, "B", 7.5, w - 6) or [""]
        ty = y - hh / 2 + (len(lines) - 1) * 4.5 - 2.5
        for ln in lines:
            text(cx + w / 2, ty, ln, "B", 7.5, white, "c")
            ty -= 9
        cx += w
    y -= hh
    all_rows = list(rows) + ([total] if total else [])
    for i, r in enumerate(all_rows):
        is_total = total is not None and i == len(all_rows) - 1
        if is_total:
            c.setFillColor(SUN)
            c.rect(x, y - row_h, W, row_h, stroke=0, fill=1)
        else:
            if i % 2:
                c.setFillColor(CREAM)
                c.rect(x, y - row_h, W, row_h, stroke=0, fill=1)
            cx = x
            for j, w in enumerate(widths):
                if j in shade_cols:
                    c.setFillColor(SOFT.get(color, CREAM))
                    c.rect(cx, y - row_h, w, row_h, stroke=0, fill=1)
                cx += w
        cx = x
        for j, w in enumerate(widths):
            val = r[j] if j < len(r) else ""
            if val:
                bold = is_total or (first_bold and j == 0)
                text(cx + 4, y - row_h + 4.5, val, "B" if bold else "R", font_size, INK)
            cx += w
        y -= row_h
    # grid
    c.setStrokeColor(LINE)
    c.setLineWidth(0.5)
    top = y + row_h * len(all_rows)
    for k in range(len(all_rows) + 1):
        c.line(x, top - k * row_h, x + W, top - k * row_h)
    cx = x
    for w in widths + [0]:
        c.line(cx, top, cx, y)
        cx += w
    return y


def tipbox(x, y, w, title_s, steps, color=TEAL, size=8.2):
    # measure
    lines = []
    for i, s in enumerate(steps):
        lab = f"{i + 1}." if not s.startswith("•") else ""
        body = s[1:].strip() if s.startswith("•") else s
        ws = wrap(body, "R", size, w - 34)
        lines.append((lab, ws))
    lead = size * 1.35
    h = 26 + sum(len(ws) for _, ws in lines) * lead + len(lines) * 2
    c.setFillColor(SOFT.get(color, CREAM))
    c.setStrokeColor(color)
    c.setLineWidth(1)
    c.roundRect(x, y - h, w, h, 6, stroke=1, fill=1)
    text(x + 10, y - 15, title_s, "B", 9.5, color)
    yy = y - 30
    for lab, ws in lines:
        if lab:
            text(x + 12, yy, lab, "B", size, color)
        else:
            text(x + 14, yy, "•", "B", size, color)
        for ln in ws:
            text(x + 26, yy, ln, "R", size, INK)
            yy -= lead
        yy -= 2
    return y - h


def pie_template(cx, cy, r, label=None):
    c.setStrokeColor(INK)
    c.setLineWidth(1)
    c.setFillColor(white)
    c.circle(cx, cy, r, stroke=1, fill=1)
    for p in range(100):
        ang = math.radians(90 - p * 3.6)
        ln = 9 if p % 10 == 0 else (6 if p % 5 == 0 else 3)
        c.setLineWidth(1 if p % 5 == 0 else 0.5)
        c.line(cx + r * math.cos(ang), cy + r * math.sin(ang),
               cx + (r - ln) * math.cos(ang), cy + (r - ln) * math.sin(ang))
        if p % 10 == 0:
            text(cx + (r + 9) * math.cos(ang), cy + (r + 9) * math.sin(ang) - 2.5, f"{p}%", "R", 6.5, GRAY, "c")
    c.setFillColor(INK)
    c.circle(cx, cy, 1.5, stroke=0, fill=1)
    # start arrow
    text(cx + 6, cy + r - 20, "start here,", "I", 6, GRAY)
    text(cx + 6, cy + r - 27, "go clockwise", "I", 6, GRAY)
    if label:
        text(cx, cy - r - 22, label, "B", 9, PLUM, "c")


def line_fields(x, y, w, labels, gap=20):
    for lab in labels:
        text(x, y, lab, "B", 8.5, INK)
        lw = pdfmetrics.stringWidth(lab, "B", 8.5) + 6
        c.setStrokeColor(LINE)
        c.line(x + lw, y - 2, w, y - 2)
        y -= gap
    return y


# =========================================================== COVER
W, H = new_page()
c.setFillColor(PLUM)
c.rect(0, H - 330, W, 330, stroke=0, fill=1)
colors = [TEAL, CORAL, SUN, LAV, MINT, PINK, SKY, PEACH]
for i, col in enumerate(colors):
    c.setFillColor(col)
    c.circle(70 + i * 68, H - 300, 18, stroke=0, fill=1)
text(56, H - 180, f"{YEAR} Budget", "B", 46, white)
text(56, H - 225, "Planner", "B", 46, SUN)
text(56, H - 258, "A pencil-and-paper version of your budget spreadsheet.", "R", 11, white)
y = H - 390
y = line_fields(56, y, W - 56, ["Name:", "Start month:"], 30)
y -= 10
section(56, y, "WHAT'S INSIDE", TEAL)
y -= 22
inside = [
    ("How it works + math cheat sheet", "every calculation the spreadsheet did, written out step by step"),
    ("Year setup", "income, expense categories, savings accounts and debts"),
    ("12 monthly sections", "transaction log, budget vs actual, and a monthly review with a pie chart to color in"),
    ("Annual overview", "every category by month, plus a year-end pie"),
    ("Savings tracker + debt tracker", "watch balances grow and debts shrink"),
]
for a, b in inside:
    text(66, y, "•", "B", 10, CORAL)
    text(80, y, a, "B", 10)
    y = para(80, y - 13, b, W - 140, "R", 9, GRAY) - 6
y -= 14
section(56, y, "YOU'LL NEED", CORAL)
y -= 22
para(66, y, "A pencil, an eraser, a calculator (your phone works) and colored pencils or markers for the pie charts.",
     W - 120, "R", 10)

# =========================================================== HOW IT WORKS
W, H = new_page()
y = banner(W, H, "How this planner works", "Do these in order. It takes about 5 minutes a day and 30 minutes at month end.")
y = tipbox(36, y, W - 72, "ONCE, AT THE START OF THE YEAR  (Year Setup pages)", [
    "Write your income sources and how much each pays you per month (take-home, after taxes).",
    "Write a monthly budget next to each expense category. Cross out ones you don't use and add your own on the blank lines.",
    "Give each category a group (Housing, Food, Debt, etc.). The groups are what you'll color in on the pie charts.",
    "Write each savings account's balance on Jan 1 and how much you plan to put in each month.",
    "List each debt with its balance, APR and payment on the Debt Tracker page.",
], TEAL) - 12
y = tipbox(36, y, W - 72, "EVERY DAY OR TWO  (Transaction Log)", [
    "Write down every money move: the date, what it was, its category, its type and the amount.",
    "Type: write I for Income (money in), E for Expense (money spent), S for Savings (money moved to savings or investing).",
    "Always write amounts as positive numbers. The type tells you which way the money went.",
    "Savings deposits: write the account name as the category (for example, Emergency Fund).",
], CORAL) - 12
y = tipbox(36, y, W - 72, "AT THE END OF EACH MONTH  (Monthly Budget + Monthly Review)", [
    "On the Transaction Log, add up the amounts for each category. Tip: check off each line with your pencil as you count it so nothing gets counted twice.",
    "Copy each category's total into the Actual column of the Monthly Budget page. Copy the Budgeted column from your Year Setup.",
    "Do the math for each row (see the cheat sheet on the next page): Remaining, % Used and Difference.",
    "On the Monthly Review page, fill in the Summary box, add up each group and color in your pie chart.",
    "Copy each category's Actual into the Annual Overview, and update the Savings and Debt trackers.",
], LAV) - 12
y = tipbox(36, y, W - 72, "COLOR KEY USED ON EVERY PAGE", [
    "• Tinted boxes = you calculate these (the cheat sheet shows how).",
    "• Yellow rows = totals. Add up the column above it.",
    "• Over budget? Circle the number in red so it jumps out when you look back.",
], SUN)

# =========================================================== CHEAT SHEET
W, H = new_page()
y = banner(W, H, "Math cheat sheet", "Each line below is a formula from the spreadsheet, turned into steps you can do with a calculator.", TEAL)
rules = [
    ("Expense: Remaining", "Budgeted − Actual", "Budget $200, spent $150  →  $200 − $150 = $50 left. A negative number means you went over: circle it in red."),
    ("Expense: % Used", "Actual ÷ Budgeted × 100", "Spent $150 of $200  →  150 ÷ 200 = 0.75 × 100 = 75%. Over 100% = over budget."),
    ("Income: Difference", "Actual − Budgeted", "Plus (+) means you earned more than planned. That's good."),
    ("Savings: Difference", "Actual − Budgeted", "Plus (+) means you saved more than planned. That's good."),
    ("Left Over", "Income − Expenses − Savings", "Do this once for the Budgeted column and once for the Actual column."),
    ("Left Over: Difference", "Actual Left Over − Budgeted Left Over", "Plus (+) means you finished the month with more than you planned."),
    ("Totals (yellow rows)", "Add every number in the column above", "Add Budgeted, Actual and Remaining separately. Total % Used = Total Actual ÷ Total Budgeted × 100."),
    ("Group total", "Add up the Actual of every category in that group", "Example: Utilities = Electric + Water + Internet + Phone."),
    ("% of spending (pie)", "Group total ÷ Total Expenses (Actual) × 100", "Round to the nearest whole %. All your groups together should add up to about 100%."),
    ("Year to date", "Add the same row across every month so far", "Do this on the Annual Overview for each category."),
    ("Budget for tracked months", "Monthly budget × number of months tracked", "If you start in January, by year end that's × 12."),
    ("Savings: next balance", "Last month's balance × (1 + yearly return ÷ 12) + this month's deposit", "Return 6% → 0.06 ÷ 12 = 0.005. $1,000 × 1.005 = $1,005 + $100 deposit = $1,105. No return? Just add the deposit."),
    ("Savings: ahead / behind", "Actual deposited so far − (Monthly plan × months so far)", "Plus (+) = ahead of plan. Minus (−) = behind."),
    ("Debt: monthly interest", "Balance × APR ÷ 12", "$3,000 at 24% APR → 3,000 × 0.24 ÷ 12 = $60 of interest this month."),
    ("Debt: total payment", "Minimum payment + extra payment", "Every extra dollar goes straight to the balance."),
]
x0, wl, wf = 36, 150, 200
wn = W - 72 - wl - wf
c.setFillColor(TEAL)
c.rect(x0, y - 20, W - 72, 20, stroke=0, fill=1)
text(x0 + 6, y - 14, "WHAT", "B", 8, white)
text(x0 + wl + 6, y - 14, "HOW TO CALCULATE", "B", 8, white)
text(x0 + wl + wf + 6, y - 14, "EXAMPLE / TIP", "B", 8, white)
y -= 20
for i, (a, b, n) in enumerate(rules):
    nl = wrap(n, "R", 7.8, wn - 10)
    bl = wrap(b, "B", 8, wf - 10)
    h = max(len(nl), len(bl), 1) * 10.5 + 8
    if i % 2:
        c.setFillColor(CREAM)
        c.rect(x0, y - h, W - 72, h, stroke=0, fill=1)
    text(x0 + 6, y - 12, a, "B", 8.2, PLUM)
    yy = y - 12
    for ln in bl:
        text(x0 + wl + 6, yy, ln, "B", 8, INK)
        yy -= 10.5
    yy = y - 12
    for ln in nl:
        text(x0 + wl + wf + 6, yy, ln, "R", 7.8, GRAY)
        yy -= 10.5
    c.setStrokeColor(LINE)
    c.line(x0, y - h, W - 36, y - h)
    y -= h
y -= 16
y = tipbox(36, y, W - 72, "HOW TO DRAW YOUR PIE CHART", [
    "Work out each group's % of spending (see above). Skip groups at 0%.",
    "The circle has 100 small tick marks. Each tick = 1%. The longer ticks are every 5% and the numbers are every 10%.",
    "Start at the top (0%). Count clockwise the number of ticks for your first group and draw a line from the edge to the center dot.",
    "Keep going from where the last slice ended. Color each slice and write its name and % in the color key.",
], CORAL)

# =========================================================== YEAR SETUP 1
W, H = new_page()
y = banner(W, H, f"Year Setup {YEAR}  ·  Income & Spending Plan", "Fill this in once. You'll copy the Budgeted numbers from here onto each month's page.", TEAL)
y = section(36, y, "INCOME  (monthly, take-home)", TEAL)
y = table(36, y, [300, 120, 120], ["Income Source", "Monthly Amount", "Notes"],
          [["Paycheck (net)"], ["Side Income"], [""], [""], [""]], TEAL, 16,
          total=["Total Monthly Income"]) - 16
y = section(36, y, "EXPENSE CATEGORIES", CORAL)
y = table(36, y, [250, 130, 120, 40], ["Category", "Group", "Monthly Budget", "Group #"],
          [[a, b] for a, b in EXP_ROWS], CORAL, 15, total=["Total Monthly Expenses"])
text(36, y - 12, "Group # is optional: number your groups 1–10 to make adding them up faster at month end.", "I", 7.5, GRAY)

# =========================================================== YEAR SETUP 2
W, H = new_page()
y = banner(W, H, f"Year Setup {YEAR}  ·  Savings, Groups & Plan Check", None, TEAL)
y = section(36, y, "SAVINGS & INVESTMENT ACCOUNTS", LAV)
y = table(36, y, [200, 115, 115, 110], ["Account", "Balance on Jan 1", "Monthly Deposit (plan)", "Yearly Return % (optional)"],
          [[s] for s in SAVINGS], LAV, 17, total=["Total"]) - 18
y = section(36, y, "SPENDING GROUPS  (these become your pie slices)", PLUM)
y = table(36, y, [36, 264, 130, 110], ["#", "Group", "Monthly Budget (add its categories)", "Pie color"],
          [[str(i + 1), g] for i, g in enumerate(GROUPS)], PLUM, 17,
          total=["", "Total (should match Total Monthly Expenses)"], shade_cols=(2,)) - 18
y = section(36, y, "PLAN CHECK  (does my plan add up?)", MINT)
y = table(36, y, [330, 210], ["Line", "Monthly Amount"],
          [["A.  Total Monthly Income"], ["B.  Total Monthly Expenses"], ["C.  Total Monthly Savings Deposits"]],
          MINT, 18, total=["Breathing room = A − B − C"]) - 12
tipbox(36, y, W - 72, "IF BREATHING ROOM IS NEGATIVE", [
    "• Your plan spends more than you earn. Lower a few expense budgets or savings deposits until A − B − C is zero or more.",
    "• Pie of your plan: work out each group's % = group budget ÷ Total Monthly Expenses × 100, and draw it on the Year-End page to compare with what really happened.",
], MINT)

# =========================================================== MONTHLY SECTIONS
for mi, m in enumerate(MONTHS):
    # --- transaction log
    W, H = new_page()
    y = banner(W, H, f"{m} {YEAR}  ·  Transaction Log",
               "Write every money move. Type: I = Income, E = Expense, S = Savings. Amounts are always positive.", PLUM)
    y = table(36, y, [52, 210, 150, 36, 92], ["Date", "Description", "Category", "Type", "Amount"],
              [[""]] * 38, PLUM, 15.3, total=["", "Page total (add the Amount column)"])
    text(36, y - 12, "Need more lines? Print an extra copy of this page.", "I", 7.5, GRAY)

    # --- monthly budget
    W, H = new_page()
    y = banner(W, H, f"{m} {YEAR}  ·  Budget vs Actual",
               "Budgeted = from Year Setup. Actual = add that category's lines on the Transaction Log.", TEAL)
    y = section(36, y, "INCOME", TEAL)
    y = table(36, y, [250, 95, 95, 100], ["Income Source", "Budgeted", "Actual", "Difference (Actual − Budgeted)"],
              [[""]] * 5, TEAL, 14, total=["Total Income"], shade_cols=(3,)) - 12
    y = section(36, y, "EXPENSES", CORAL)
    y = table(36, y, [168, 78, 74, 74, 82, 64], ["Category", "Group", "Budgeted", "Actual",
                                                 "Remaining (Budgeted − Actual)", "% Used (Actual ÷ Budgeted × 100)"],
              [[a, b] for a, b in EXP_ROWS], CORAL, 14.2, total=["Total Expenses"], shade_cols=(4, 5),
              font_size=7.5)
    text(36, y - 11, "Remaining below zero or % Used over 100%? Circle it in red.", "I", 7.5, CORAL)

    # --- monthly review
    W, H = new_page()
    y = banner(W, H, f"{m} {YEAR}  ·  Monthly Review", "Fill in after the Budget vs Actual page.", LAV)
    y = section(36, y, "SAVINGS & INVESTING", LAV)
    y = table(36, y, [250, 95, 95, 100], ["Account", "Budgeted", "Actual", "Difference (Actual − Budgeted)"],
              [[s] for s in SAVINGS], LAV, 14, total=["Total Savings"], shade_cols=(3,)) - 12
    y = section(36, y, "SUMMARY", MINT)
    y = table(36, y, [250, 95, 95, 100], ["", "Budgeted", "Actual", "Difference"],
              [["Income (total from Budget page)"], ["Expenses (total from Budget page)"],
               ["Savings (total from above)"], ["Left Over = Income − Expenses − Savings"]],
              MINT, 15, first_bold=True, shade_cols=(3,)) - 4
    text(36, y - 8, "Difference: Income, Savings and Left Over = Actual − Budgeted.  Expenses = Budgeted − Actual.  Plus (+) is always good.",
         "I", 7.2, GRAY)
    y -= 22
    top_y = y
    y = section(36, y, "SPENDING BY GROUP  (for your pie)", PLUM)
    y = table(36, y, [96, 62, 58, 54], ["Group", "Spent (add its categories)", "% of total spending", "Color"],
              [[g] for g in GROUPS], PLUM, 15.5, total=["Total", "", "100%"], shade_cols=(1, 2), font_size=7.5)
    text(36, y - 10, "% of total = group Spent ÷ Total Spent × 100", "I", 7, GRAY)
    pie_template(W - 36 - 125, top_y - 128, 100, f"Where my money went in {m}")
    yb = y - 30
    yb = section(36, yb, "REFLECT", SUN)
    yb -= 8
    line_fields(36, yb, W - 36, ["My win this month:", "One thing I'll change next month:"], 22)

# =========================================================== ANNUAL OVERVIEW
W, H = new_page("l")
y = banner(W, H, f"Annual Overview {YEAR}  ·  Spending by Category",
           "At each month's end, copy each category's Actual from the Budget vs Actual page. Total = add across the row.", TEAL)
widths = [120] + [41] * 12 + [58, 52]
y = table(36, y, widths, ["Category"] + MAB + ["Year Total", "Budget × months"],
          [[a] for a, _ in EXP_ROWS], TEAL, 13.4, total=["Total Expenses"], shade_cols=(13, 14), font_size=6.8)

W, H = new_page("l")
y = banner(W, H, f"Annual Overview {YEAR}  ·  Year at a Glance",
           "Copy the Actual totals from each Monthly Review summary. Left Over = Income − Expenses − Savings.", TEAL)
y = table(36, y, widths, ["Line"] + MAB + ["Year Total", "Year Budget"],
          [["Income"], ["Expenses"], ["Savings"], ["Left Over"]], TEAL, 22, shade_cols=(13, 14), first_bold=True) - 16
top = y
y = section(36, y, "YEAR-END SPENDING BY GROUP", PLUM)
y = table(36, y, [110, 85, 75, 85, 75, 50], ["Group", "Planned for year (monthly × 12)", "% of plan",
                                            "Actually spent (add 12 months)", "% of spending", "Color"],
          [[g] for g in GROUPS], PLUM, 15.5, total=["Total", "", "100%", "", "100%"], shade_cols=(2, 4), font_size=7.5)
pie_template(W - 36 - 112, top - 125, 92, "My year: where it all went")

# =========================================================== SAVINGS TRACKER
W, H = new_page("l")
y = banner(W, H, f"Savings & Investment Tracker {YEAR}",
           "Each month, write each account's balance. Use your real balance from the bank, or calculate it with the steps below.", LAV)
y = table(36, y, [110, 62] + [41] * 12 + [55], ["Account", "Jan 1 Balance"] + MAB + ["Year growth"],
          [[s] for s in SAVINGS], LAV, 20, total=["TOTAL"], shade_cols=(14,), font_size=7.5) - 6
y = table(36, y, [110, 62] + [41] * 12 + [55], ["Deposits (actual)", "Plan / month"] + MAB + ["Year Total"],
          [[s] for s in SAVINGS], LAV, 18, total=["TOTAL"], font_size=7.5) - 12
tipbox(36, y, W - 72, "HOW TO CALCULATE A PROJECTED BALANCE (if you don't have the real one)", [
    "Find the monthly return: yearly return % ÷ 100 ÷ 12. For example, 6% → 0.06 ÷ 12 = 0.005.",
    "New balance = last month's balance × (1 + monthly return) + this month's deposit. In January, last month's balance = your Jan 1 balance.",
    "Year growth = December balance − Jan 1 balance. Ahead or behind plan = total deposits so far − (plan per month × months so far).",
], LAV)

# =========================================================== DEBT TRACKER
W, H = new_page("l")
y = banner(W, H, f"Debt Tracker {YEAR}", "List each debt once in January. Shaded boxes are calculated.", CORAL)
y = table(36, y, [120, 75, 55, 80, 75, 85, 85, 145],
          ["Debt", "Balance (Jan 1)", "APR %", "Minimum Payment", "Extra Payment", "Total Payment (Min + Extra)",
           "Monthly Interest (Balance × APR ÷ 12)", "Target Payoff Date"],
          [[""]] * 8, CORAL, 18, total=["Total"], shade_cols=(5, 6)) - 14
y = section(36, y, "BALANCE AT THE END OF EACH MONTH  (from your statement)", CORAL)
y = table(36, y, [120] + [44] * 12 + [72], ["Debt"] + MAB + ["Paid off this year (Jan 1 − Dec)"],
          [[""]] * 8, CORAL, 17, total=["Total"], shade_cols=(13,), font_size=7.5) - 12
tipbox(36, y, W - 72, "WHICH DEBT TO ATTACK FIRST?  (APR = the yearly interest rate)", [
    "• APR above 7%: pay these down first, after essentials and any employer retirement match. Circle them in red.",
    "• APR 4%–7%: split extra money between paying debt and investing. Keep emergency cash first.",
    "• APR below 4%: investing can make more sense, but keep making every payment and plan for a job or cash-flow hiccup.",
], CORAL)

c.save()
print("pages", page_no[0])
