# OfferProof

Check an internship offer before paying or sharing documents. A student submits a WhatsApp message, an email, an
offer letter PDF, a screenshot or a website link. OfferProof reads the details, checks the company, website and
recruiter, scores the risk with fixed rules, and shows what was verified, what looks wrong and what could not be
checked. Every case is stored so a later submission can be linked to it by UPI ID, phone number or wording.

It never says an offer is fake. Each fact in a report is one of: **verified**, **warning signal**, **could not check**.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
# production
npm run build && npm start
```

Node 20+ (built and tested on Node 22). No API keys, no accounts, no paid services. The first request needs network
access for the website, DNS and domain-registry checks; with no network every external check degrades to
"could not check" instead of failing.

## What is where

```
app/
  page.js                 submit form + recent checks
  case/[id]/page.js       the report
  cases/page.js           case log (cross-case linking lives here)
  how-it-works/page.js    rules, weights, limits
  api/analyze             extract -> checks -> rules -> score -> link -> store
  api/pdf                 PDF text layer extraction (pdfjs)
  api/link                fetch a submitted URL and return its text
lib/
  extract.js              field extraction (company, role, stipend, deadline, payment, UPI, phones, identifiers)
  lexicon.js              English + Telugu terms for fees, pressure, sensitive documents
  rules.js                every rule, its state and its weight
  score.js                weights -> risk score -> level
  link.js                 cross-case matching (UPI, phone, email, website, wording similarity)
  analyze.js              orchestrator, with per-check timeouts
  store.js                JSON case store (data/cases.json) + seeds (data/seeds.json)
  checks/website.js       page fetch, careers links, company mention, role match
  checks/domain.js        DNS MX/A + RDAP registration date
  checks/identifiers.js   CIN structure check, GSTIN checksum
public/
  tesseract/ tesseract-core/ tessdata/   self-hosted OCR engine and English + Telugu language data
  fonts/                                 self-hosted Instrument Serif and Noto Sans Telugu
scripts/
  generate-seeds.mjs      rebuild data/seeds.json by running the real pipeline on the sample cases
  shots.mjs               screenshots of every page (needs a running server + puppeteer-core)
  interaction-test.mjs    paste / OCR / link flows in a headless browser
  pdf-test.mjs            PDF upload flow + "company name only" case
```

## How the risk level is decided

Rules add weights; 8+ is high risk, 4-7 caution, 1-3 mostly clear, 0 no warning signals. A link to a case already
rated high adds 2. Examples: payment as a condition of selection +3, payment to a personal UPI handle +3, deadline
under an hour +3, Aadhaar/PAN/bank details +3, OTP or card details +4, recruiter on free mail +3, recruiter domain
different from the company +3, domain registered under 90 days ago +3, site does not load +2, same UPI/phone/wording
as another case +3 to +4.

A fee that is only mentioned is not flagged. "We charge no registration fee" is reported as a verified statement; "pay
a refundable registration fee of Rs 999 within ten minutes to confirm your seat" is flagged three ways.

## What it cannot do

- Company registration is never confirmed: there is no free MCA API. A CIN is checked for structure, a GSTIN for its
  checksum, which proves the number is well formed, not that the company owns it.
- Domain age is a signal, not proof. New domains are common in scams; new companies are real too.
- Cross-case linking only knows the cases already stored.
- Telugu OCR is slower and less accurate than English; every OCR result is editable before it is checked.
- Storage is a JSON file for local use. A deployed instance needs a real database (Neon/Postgres) or the case log
  resets on every cold start.
- The three sample cases are constructed examples, marked "sample data" in the UI. Their company checks were run
  live when the seeds were generated, so the third one uses a real public careers page (Zoho) as the clean example.

## Demo path (about 90 seconds)

1. Home page, click the sample chip **Fee + UPI + 10-minute deadline**. Show the verdict, the nine warning signals
   with their quotes, and the "could not check" block.
2. On that report, click **Run this again as a new case**. The new report links back to the sample: the same UPI ID
   and the same wording, matched live.
3. Open **Case log**, then **Same UPI, different company**. The linked-cases panel shows `Same UPI ID: nexora.hr@ybl`
   and `53% of the wording matches` under a second company name.
4. Back on the home page, open the **Screenshot** tab, keep the language on **Telugu + English**, and upload
   `demo/telugu-offer-screenshot.png`. The recognised text appears in the box, Telugu included. Submit it: the report
   shows `English + Telugu`, the ₹999 request, the 10-minute deadline, the Aadhaar/PAN ask, and links to both samples.
5. Optional, to show the honesty case: paste only `Nexora Technologies` and submit. The report says **Not enough to
   check**, scores nothing, and asks for the recruiter email, the letter or the website.

`demo/sample-offer-letter.pdf` is a text-layer PDF for the offer-letter path. `demo/telugu-offer-screenshot.png` is
the image used for the OCR path.
