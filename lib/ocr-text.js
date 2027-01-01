/* OCR text arrives wrapped in the app's chrome: the clock, the contact name at the top,
   "TODAY", and the input-bar placeholder at the bottom. Those lines are not part of the
   message, and they caused two visible defects: a Telugu input placeholder made a pure
   English message read as "English + Telugu", and a rupee sign read as an asterisk
   stripped the currency off the stipend. Both are fixed here, once, before extraction. */

const TIME_ONLY = /^\d{1,2}[:.]\d{2}\s*(am|pm)?$/i;
const DATE_HEADER = /^(today|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b[\s,]*$/i;
const STATUS_BAR = /^(\d{1,3}\s*%|wifi|signal|battery|charging|carrier|sim)$/i;
const PLACEHOLDER = /^(message|message or email|type a message|send a message|text message|reply|i?message|సందేశం.*|సందేశం రాయండి.*|మెసేజ్.*)$/i;

export function stripChatChrome(raw = '') {
  const lines = String(raw).split(/\r?\n/);
  const kept = lines.filter((line, index) => {
    const t = line.trim();
    if (!t) return true;
    if (TIME_ONLY.test(t) || DATE_HEADER.test(t) || STATUS_BAR.test(t) || PLACEHOLDER.test(t)) return false;
    // A short top line with no sentence punctuation is the contact name in a chat capture.
    if (index <= 1 && t.length <= 40 && !/[.!?]/.test(t) && t.split(/\s+/).length <= 4 && !/\b(from|dear|hi|hello|subject)\b/i.test(t)) {
      return false;
    }
    return true;
  });
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* The rupee sign is often read as * or x before a number. Put the currency back so the
   stipend is never a bare number. */
export function restoreCurrency(text = '') {
  return String(text)
    .replace(/(^|[\s(])[*✱xX×]\s*(?=\d)/g, '$1₹')
    .replace(/\bRs\.?\s*(?=\d)/gi, '₹')
    .replace(/₹\s+(?=\d)/g, '₹');
}

export function cleanOcrText(raw = '') {
  return restoreCurrency(stripChatChrome(raw));
}
