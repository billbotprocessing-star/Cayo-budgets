import subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

F = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
W = 1170


def shot(name, rows, dark=False, split=False):
    bg, ink, mute, line = ((0, 0, 0), (240, 240, 240), (150, 150, 155), (40, 40, 44)) if dark else ((255, 255, 255), (20, 20, 25), (120, 120, 128), (230, 230, 235))
    H = 260 + sum(150 if split else 120 for r in rows if r[0] == "row") + sum(90 for r in rows if r[0] == "hdr")
    im = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(im)
    f, fb, fs, fh = ImageFont.truetype(F, 44), ImageFont.truetype(FB, 46), ImageFont.truetype(F, 36), ImageFont.truetype(FB, 40)
    d.text((60, 30), "9:41", font=fs, fill=ink)
    d.text((60, 100), "Checking ...4417", font=fb, fill=ink)
    d.text((60, 170), "Available balance $5,305.08", font=fs, fill=mute)
    y = 260
    for r in rows:
        if r[0] == "hdr":
            d.text((60, y + 20), r[1], font=fh, fill=mute)
            y += 90
            continue
        _, merchant, amt, sub = r
        if split:
            d.text((60, y + 10), merchant, font=f, fill=ink)
            d.text((60, y + 70), sub, font=fs, fill=mute)
            w = d.textlength(amt, font=fb)
            d.text((W - 60 - w, y + 70), amt, font=fb, fill=ink)
            y += 150
        else:
            d.text((60, y + 15), merchant, font=f, fill=ink)
            w = d.textlength(amt, font=fb)
            d.text((W - 60 - w, y + 15), amt, font=fb, fill=ink)
            d.text((60, y + 70), sub, font=fs, fill=mute)
            y += 120
        d.line((60, y - 4, W - 60, y - 4), fill=line, width=2)
    im.save(f"/home/claude/shots/{name}.png")


A = [("hdr", "Today"), ("row", "Starbucks Store 1234", "-$6.45", "Food & Drink"),
     ("row", "Online Transfer to CHK 123456789", "-$200.00", "Transfer"),
     ("hdr", "Yesterday"), ("row", "Payroll Direct Deposit", "+$3,467.50", "Income"),
     ("row", "Shell Oil 5741", "-$48.00", "Gas"),
     ("hdr", "Mon, Nov 24"), ("row", "Publix #1234", "-$142.18", "Groceries"),
     ("row", "Netflix.com", "-$15.99", "Entertainment")]
B = [("hdr", "Mon, Nov 24"), ("row", "Publix #1234", "-$142.18", "Groceries"),
     ("row", "Netflix.com", "-$15.99", "Entertainment"),
     ("hdr", "Fri, Nov 21"), ("row", "Duke Energy", "-$186.40", "Utilities"),
     ("row", "Chewy.com", "-$62.35", "Pets")]
shot("light_list", A)
shot("dark_list", A, dark=True)
shot("split_lines", B, split=True)
shot("overlap", B)


def prep_like_app(path):  # same steps as prepImage() in the app
    im = Image.open(path).convert("L")
    k = min(2, max(1, 1400 / im.width))
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if sum(im.getdata()) / (im.width * im.height) < 110:
        im = ImageOps.invert(im)
    out = path.replace(".png", "_prep.png")
    im.save(out)
    return out


import json
texts = {}
for n in ["light_list", "dark_list", "split_lines", "overlap"]:
    p = prep_like_app(f"/home/claude/shots/{n}.png")
    texts[n] = subprocess.run(["tesseract", p, "-", "-l", "eng", "--psm", "3"], capture_output=True, text=True).stdout
json.dump(texts, open("/home/claude/shots/ocr.json", "w"), indent=1)
for n, t in texts.items():
    print("=====", n); print(t.strip())
