/* Optional reading pass on Cloudflare Workers AI.
   The model only extracts and comments; the 30-point score stays with lib/rules.js.
   No binding (local run, or AI unavailable) means the report is exactly the rules-only one. */

/* Pinned on purpose. llama-3.1-8b-instruct is deprecated on Workers AI and answers 5028
   (the whole read then falls back to rules only), so this is the fast 70B fp8 build:
   about 1.6s a call and roughly 24 neurons per read, which against the free 10,000
   neurons a day works out to about 400 reads a day before the model goes quiet and the
   report degrades to the rules-only version. Change this id only with a live check. */
const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const TIMEOUT_MS = 9000;

const SCHEMA_HINT = `Return strict JSON with this shape and nothing else:
{
  "company": "employer name or empty string",
  "role": "job title or empty string",
  "stipend": "stipend text or empty string",
  "deadline": "any deadline text or empty string",
  "fee": "amount of money the candidate is asked to pay, or empty string",
  "payment_handle": "UPI id, bank account or wallet asked for, or empty string",
  "documents": ["documents the candidate is asked to send"],
  "notes": [{ "observation": "what looks off in this message", "why": "one short reason" }]
}
Rules for the answer: use only what the message says, never invent a company or a fee. notes may be empty.
Do not judge whether the offer is fake or genuine; describe what is unusual about the message itself.`;

function parseLoose(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  const text = String(raw);
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

async function binding() {
  // A test hook: lets the merge and the report be checked without a Cloudflare account.
  if (process.env.OFFERPROOF_FAKE_AI === '1') {
    return {
      async run() {
        return {
          response: JSON.stringify({
            company: 'Nexora Technologies Pvt Ltd',
            role: 'Web Development Intern',
            stipend: 'Rs 25,000 per month',
            deadline: 'within 24 hours',
            fee: '1,200',
            payment_handle: 'nexora.hr@ybl',
            documents: ['Aadhaar card'],
            notes: [
              {
                observation: 'The message asks for a payment handle on a consumer UPI app rather than a company account.',
                why: 'Company payroll and fees normally move through a business account.',
              },
            ],
          }),
        };
      },
    };
  }
  try {
    const mod = await import('@opennextjs/cloudflare');
    const ctx = mod.getCloudflareContext?.();
    return ctx?.env?.AI || null;
  } catch {
    return null;
  }
}

export async function aiRead(text) {
  const ai = await binding();
  if (!ai) return { available: false, reason: 'no-binding' };

  const user = `Message a student received about an internship:\n\n"""\n${String(text).slice(0, 6000)}\n"""\n\n${SCHEMA_HINT}`;

  try {
    const call = ai.run(MODEL, {
      messages: [
        { role: 'system', content: 'You read job-offer messages and pull out facts. You answer with JSON only.' },
        { role: 'user', content: user },
      ],
      max_tokens: 700,
      temperature: 0.1,
    });
    const res = await Promise.race([call, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS))]);
    const parsed = parseLoose(res?.response ?? res);
    if (!parsed) return { available: false, reason: 'unreadable' };
    return {
      available: true,
      model: MODEL,
      extraction: {
        company: String(parsed.company || '').slice(0, 120),
        role: String(parsed.role || '').slice(0, 120),
        stipend: String(parsed.stipend || '').slice(0, 80),
        deadline: String(parsed.deadline || '').slice(0, 80),
        fee: String(parsed.fee || '').slice(0, 40),
        paymentHandle: String(parsed.payment_handle || '').slice(0, 120),
        documents: Array.isArray(parsed.documents) ? parsed.documents.slice(0, 6).map((d) => String(d).slice(0, 40)) : [],
      },
      notes: Array.isArray(parsed.notes)
        ? parsed.notes
            .filter((n) => n && n.observation)
            .slice(0, 5)
            .map((n) => ({ observation: String(n.observation).slice(0, 240), why: String(n.why || '').slice(0, 160) }))
        : [],
    };
  } catch (err) {
    return { available: false, reason: err?.message === 'timeout' ? 'timeout' : 'error' };
  }
}
