from PIL import Image, ImageDraw, ImageFont

W, H = 900, 1180
img = Image.new('RGB', (W, H), '#ece5dd')
d = ImageDraw.Draw(img)

latin = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 24)
latin_b = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
tel = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansTelugu-Regular.ttf', 24)
small = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 19)

def has_tel(s):
    return any('\u0c00' <= ch <= '\u0c7f' for ch in s)

# header bar
d.rectangle([0, 0, W, 84], fill='#075e54')
d.text((28, 26), 'Nexora Technologies', font=latin_b, fill='white')
d.text((28, 58), 'online', font=small, fill='#d7efe8')

bubbles = [
    ("Congratulations! You have been selected for the", latin),
    ("Web Development Intern position.", latin),
    ("Stipend Rs 25,000 per month.", latin),
    ("సీటు కన్ఫర్మ్ చేయడానికి రిజిస్ట్రేషన్ ఫీజు", tel),
    ("రూ. 999 వెంటనే చెల్లించండి.", tel),
    ("Pay to UPI: nexora.hr@ybl", latin_b),
    ("within 10 minutes or your seat will be released.", latin),
    ("Send a photo of your Aadhaar card and PAN card.", latin),
    ("Regards, Ravi Kumar, HR Manager", latin),
    ("hr.nexora.tech@gmail.com", small),
]

y = 116
for text, font in bubbles:
    pad = 18
    bbox = d.textbbox((0, 0), text, font=font)
    w = bbox[2] - bbox[0] + pad * 2
    h = bbox[3] - bbox[1] + pad * 2
    x0 = 30 if bubbles.index((text, font)) % 2 == 0 else W - w - 30
    d.rounded_rectangle([x0, y, x0 + w, y + h], radius=12, fill='white')
    d.text((x0 + pad, y + pad - 4), text, font=font, fill='#111111')
    y += h + 14

img.save('/downloads/offerproof-ocr-test.png')
print('saved', img.size)
