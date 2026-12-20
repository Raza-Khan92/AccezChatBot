const NUMBER_RE = /\d[\d,]*(?:\.\d+)?/g

const EASTERN = '٠١٢٣٤٥٦٧٨٩'
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹'

/** Arabic-Indic and Persian digits and separators to plain ASCII, so a number cannot hide in Arabic script. */
export function toAscii(s: string): string {
  return s
    .replace(/[٠-٩۰-۹]/g, (d) => String(Math.max(EASTERN.indexOf(d), PERSIAN.indexOf(d))))
    .replace(/٪/g, '%')
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
}

const ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad]/g
const ARABIC_MARKS = /[\u064b-\u065f\u0670\u0640]/g
const LOOKALIKE: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ѕ: 's', ј: 'j', һ: 'h', ԁ: 'd', ԛ: 'q', ɡ: 'g',
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X',
  α: 'a', ε: 'e', ι: 'i', ο: 'o', ν: 'v', ρ: 'p', τ: 't', υ: 'u', Α: 'A', Β: 'B', Ε: 'E', Ο: 'O', Ρ: 'P', Τ: 'T',
}

/**
 * Normal form used by every output check: ASCII digits, compatibility forms folded, invisible characters and Arabic
 * diacritics removed, Cyrillic and Greek look-alikes turned into Latin letters. Checks run on this, never on raw text.
 */
export function fold(s: string): string {
  return toAscii(s)
    .normalize('NFKC')
    .replace(ZERO_WIDTH, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[\u0370-\u03ff\u0400-\u04ff\u0250-\u02af]/g, (ch) => LOOKALIKE[ch] ?? ch)
}

const norm = (s: string) => s.replace(/,/g, '')

/** Numbers in the reply that appear nowhere in the text the reply was allowed to draw on. */
// The "3" in the brand name 3eesh.life is not a number.
const BRAND = /3eesh/gi
const numbersIn = (s: string) => (fold(s).replace(BRAND, 'eesh').match(NUMBER_RE) ?? []).map(norm)

export function ungroundedNumbers(reply: string, grounding: string): string[] {
  const known = new Set(numbersIn(grounding))
  return [...new Set(numbersIn(reply))].filter((n) => !known.has(n))
}

const NUMBER_WORDS = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|twenty[- ]five|thirty|forty|fifty|hundred'

/** Phrases the assistant must never say. The owner ruled these out (English and Arabic wordings). */
const BANNED = [
  /\b400\s*(\+|plus)/i,
  /\+\s*400\b/,
  /\b400\s*(channels?|قنا[ةو]ات?|قنوات)/i,
  /(more than|over|أكثر من|اكثر من)\s*400\b/i,
  /\bcheckout\.com\b/i,
  // Which payment gateway applies, and what decides it, is not confirmed (owner ruling D-10).
  /(gateway|stripe|tap payments?)[^.\n]{0,80}\bdepends?\b[^.\n]{0,60}(account|settings?|set ?up|country|plan|region)/i,
  /(بوابة|بوابتي|الدفع)[^.\n]{0,80}(يعتمد|تعتمد|حسب)[^.\n]{0,60}(إعدادات|الحساب|حسابك|البلد|الخطة|الدولة)/,
  // Fee percentages other than the published 3% platform fee are never stated (owner rulings D-18, D-31).
  /(fee|fees|commission)[^.\n]{0,60}\d+(\.\d+)?\s?%|\d+(\.\d+)?\s?%[^.\n]{0,60}(fee|fees|commission)/i,
  new RegExp(`(fee|fees|commission)[^.\\n]{0,60}\\b(${NUMBER_WORDS})\\b[- ]*(per ?cent|percent|%)|\\b(${NUMBER_WORDS})\\b[- ]*(per ?cent|percent)[^.\\n]{0,60}(fee|fees|commission)`, 'i'),
  /\d+(\.\d+)?\s?%\s*(of|on|per|from)\s+(each|every|the|your|a|any)?\s*(booking|transaction|sale|payment|reservation|order)s?/i,
  /(رسوم|عمولة)[^.\n]{0,60}\d+(\.\d+)?\s?%|\d+(\.\d+)?\s?%[^.\n]{0,60}(رسوم|عمولة)/,
  /(رسوم|عمولة)[^.\n]{0,60}(بالمئة|بالمائة|في المئة|في المائة)/,
  // 3eesh.life rebrand (owner ruling D-29): the old name and address, retired plans and prices, trade lists, Free plan limits, reminders.
  /provider\.accez\.cloud/i,
  /\bAccez(?:'s)?\s+(?:service[- ]providers?|providers?)\s+(?:solution|portal|marketplace|side|plans?|accounts?|app|platform)/i,
  /\b(?:service[- ]provider|provider)\s+portal\b/i,
  /\bAccez marketplace\b/i,
  // No plans exist any more (owner ruling D-31): block a plan being priced, described or used, but allow "there is no Growth plan".
  /\b(?:starter|pro|growth|basic|professional|enterprise)\b(?:\s+plans?)?\s+(?:costs?|is|includes?|has|gives|offers|at|for)\b[^.\n]{0,30}(?:SAR|\d|riyal|month|staff|services|fee|unlimited|everything)/i,
  // Listing plans as if they exist is blocked; a denial ("there is no Free, Growth, Starter or Pro plan") is allowed.
  /(?<!\b(?:no|not|neither|nor|none of)\b[^.\n]{0,40})(?:\b(?:free|growth)\s*,\s*(?:starter|pro)\b|\b(?:starter|pro)\s*(?:,|and)\s*growth\b)/i,
  /\b(?:on|with|in|to|choose|pick|upgrade to)\s+(?:the|a|your)\s+(?:free|growth|basic|professional|enterprise|starter|pro|paid)\s+plan\b/i,
  /\bSAR\s?(?:75|184)\b|\b(?:75|184)\s?(?:SAR|riyals?|ريال)/i,
  // Retired prices and fee rules (owner ruling D-31): SAR 185, SAR 40 or 150 a month, 3.5%, a fee only on a new client's first booking,
  // free direct bookings, Free plan limits, trial lengths, a SAR 300 cap, launch offers, VAT rates, and "commission" for our fee.
  /(?<![\d.,])185(?![.,]?\d)/,
  /\bSAR\s?(?:40|150)\s*(?:a|per|\/)\s*month|\b(?:40|150)\s?(?:SAR|riyals?|ريال)\s*(?:a\s+month|per\s+month|\/\s*month|شهري)/i,
  /(?<![\d.,])3\.5\s?%/,
  // The old 3% platform fee (D-31) is retired by D-33: 3% is never stated, in any context.
  /(?<![\d.,])3\s?%/,
  // The old worked example (SAR 200 booking = SAR 6, SAR 3 after a SAR 100 refund) is retired with it: now SAR 2 and SAR 1.
  /\b(?:SAR|ر\.?\s?س)\s?[36](?![\d.,]?\d)|(?<![\d.,])[36]\s?(?:SAR\b|ريال|ريالات|ر\.?\s?س)/i,
  /\bnew clients?'?s?\s+first\b|\bfirst\s+(?:marketplace\s+)?booking\b[^.\n]{0,40}\b(?:fee|charged|only)\b|\bonly\b[^.\n]{0,40}\bfirst\s+(?:marketplace\s+)?booking\b|\bdirect bookings?\s+(?:have|has|carry|pay|are)\s+(?:no|free)/i,
  /أول حجز[^.\n]{0,25}عميل جديد|عميل جديد[^.\n]{0,25}أول حجز/,
  /\b\d+\s+(?:check-ins|work orders)\s+(?:per|a|each)\s+month\b|\b\d+\s+residents\b/i,
  /\b\d+[- ]?days?\s+(?:free\s+)?trial\b|\btrial\s+(?:period|lasts|of\s+\d)|\bfree trial\s+(?:is|lasts|of|for)\b|تجربة مجانية\s*(?:لمدة|مدتها)/i,
  /(?:\bcap(?:ped)?\b|\bmaximum\b|\bat most\b|\bno more than\b|سقف|حد أقصى|بحد أقصى)[^.\n]{0,30}(?<![\d.,])300(?![.,]?\d)/i,
  /\bfirst\s+1,?000\s+customers\b|أول\s+1,?000|\blaunch\s+(?:offer|discount|price|promotion)\b/i,
  // Owner sheet D-32 (20 Dec 2026): never talk about a trial or a discount for Accez or 3eesh.life, not even to deny one.
  // Promo codes and loyalty points (discounts a business gives its own customers) stay allowed.
  /\b(?:free\s+)?trials?\b|فترة\s+تجريبية|تجربة\s+مجانية|نسخة\s+تجريبية|الفترة\s+التجريبية/i,
  /\bno\s+(?:special\s+)?discounts?\b|\b(?:isn't|is\s+not|aren't|are\s+not|there's\s+no|there\s+is\s+no|without)\s+(?:a\s+|any\s+)?(?:special\s+)?discounts?\b|\b(?:accez|3eesh life|we)\s+(?:does\s+not\s+|doesn't\s+|do\s+not\s+|don't\s+)?(?:offers?|gives?|provides?)\s+(?:a\s+|any\s+)?discounts?\b|\bdiscounts?\s+(?:on|for|off)\s+(?:the\s+)?(?:platform\s+fee|3\s?%|fee|signing|joining|sign-?up|yearly|annual|plans?|pricing|large)/i,
  /(?:لا\s+(?:توجد|يوجد)|بدون|دون|ليس\s+هناك|لا\s+نقدم|لا\s+تقدم)\s+(?:أي\s+)?(?:خصم|خصومات|تخفيض|تخفيضات)/,
  /\bVAT\b[^.\n]{0,30}(?<![\d.,])\d+(?:\.\d+)?\s?%|(?<![\d.,])\d+(?:\.\d+)?\s?%\s*VAT\b|ضريبة القيمة المضافة[^.\n]{0,30}\d+\s?%/i,
  /\bcommissions?\b|عمولة|عمولات|العمولة/i,
  // Owner ruling 20 Dec 2026: the assistant never says how tips, Airbnb, Booking.com or Expedia reservations, or bookings the business
  // enters itself (phone, walk in) relate to the platform fee. The company's Arabic name is شركة كلاود فالي, never a translation.
  // Owner sheet D-32: never say anything about tips (EN and AR), not how they relate to the fee and not that they exist.
  /\b(?:tips?|tipping|gratuit(?:y|ies))\b/i,
  /إكرامي|بقشيش/,
  /\b(?:airbnb|booking\.com|expedia)\b[^.\n]{0,80}\b(?:no|not|without|free of|exempt|don'?t|do not)\b[^.,;\n]{0,25}\b(?:fees?|charged|pay)\b|\bno\s+(?:accez\s+)?(?:platform\s+)?fee\b[^.\n]{0,80}\b(?:airbnb|booking\.com|expedia)\b/i,
  /\b(?:walk[- ]?ins?|phone bookings?|bookings? (?:you|the business|businesses|staff) (?:add|adds|enter|enters)|(?:add|added|enter|entered) (?:yourself|itself|themselves))\b[^.\n]{0,80}\b(?:no|not|free of|without|only)\b[^.,;\n]{0,40}\bfees?\b/i,
  /وادي السحاب/,
  /\b(?:card\s+)?processing\s+(?:fees?\s+)?(?:is|are)\s+(?:free|included)\b|\bincludes?\s+(?:card\s+|payment\s+)?processing\b/i,
  /\b(?:built|made|designed|aimed|tailored|perfect|ideal|created)\s+(?:especially\s+|specifically\s+|mainly\s+)?for\s+(?:salons?|barbers?|barber ?shops?|spas?|clinics?|coaches|(?:personal |fitness )?trainers?|beauty)/i,
  /\b(?:such as|like|including|e\.g\.?)\s+(?:a\s+|an\s+)?(?:salons?|barbers?|barber ?shops?|spas?|clinics?|gyms?|(?:personal |fitness )?trainers?|coaches)\b/i,
  /\b(?:salons?|barbers?|barber ?shops?|spas?|clinics?|gyms?|trainers?|coaches)\b[^.\n]{0,25}(?:,|\band\b|\bor\b)[^.\n]{0,25}\b(?:salons?|barbers?|barber ?shops?|spas?|clinics?|gyms?|trainers?|coaches)\b/i,
  /(?:مثل|كـ|ومنها|منها)\s*(?:ال)?(?:صالون|حلاق|سبا|عياد|مدرب|نواد|الصالونات)/,
  /(?:صالون|حلاق|سبا|عياد|مدرب)[^.\n]{0,25}(?:،|,|\sو|\sأو)\s*(?:ال)?(?:صالون|حلاق|سبا|عياد|مدرب)/,
  // There are no staff or service limits (owner ruling D-31), so a staff or service count is always a retired limit.
  /\b\d+\s*services\b/i,
  /\b\d+\s*(?:staff|team members|staff members|employees)\b/i,
  /\b(?:send|sends|sent|sending|automatic(?:ally)?|automated)\b[^.\n]{0,40}(?<!check-in )\breminders?\b/i,
  /(?:ترسل|يرسل|تُرسل|يُرسل|إرسال|تلقائي)[^.\n]{0,40}تذكير(?![^.\n]{0,20}الوصول)/,
]

/**
 * The published platform fee (owner ruling D-33, Dec 2026): 1% for both solutions (it was 3%). It is taken out before the BANNED checks
 * run, so every other percentage (3%, 3.5%, 5%, 10% ...) is still rejected. MISUSED_FEE runs on the text before it is taken out, because
 * it is about the 1% itself: it is the platform fee, never the bank or card processing fee.
 */
const PUBLISHED_FEE = /(?<![\d.,])1\s?%/g
const MISUSED_FEE = [
  /\b(?:processing|bank|card|stripe|tap)\b[^.\n]{0,30}\b(?:fees?|charges?|rates?)\b[^.\n]{0,15}\b(?:is|are|of|at)\s+(?:also\s+|only\s+)?1\s?%|(?<![\d.,])1\s?%\s+(?:processing|bank|card)\s+(?:fee|charge)/i,
  /(?:رسوم\s+(?:ال)?معالجة|رسوم\s+(?:ال)?بنك|(?:ال)?بنك)[^.\n،]{0,30}(?<![\d.,])1\s?%/,
]

export function bannedPhrase(reply: string): string | null {
  const folded = fold(reply)
  const misused = MISUSED_FEE.find((re) => re.test(folded))
  if (misused) return misused.source
  // The dot in 3eesh.life is not the end of a sentence for the rules below.
  const text = folded.replace(/3eesh\.life/gi, '3eesh life').replace(PUBLISHED_FEE, ' the published fee ')
  return BANNED.find((re) => re.test(text))?.source ?? null
}

/**
 * "No monthly fee" is true only of 3eesh.life. Accez property management has an optional monthly add-on, so for it (or for both
 * solutions together) the wording is "no plans to buy" (owner sheet D-32, 20 Dec 2026). A sentence that says "no monthly fee" must
 * name 3eesh.life and must not also be about property management, Accez or both solutions.
 */
const NO_MONTHLY = /\bno (?:monthly|subscription) (?:fees?|charges?)\b|\bno monthly (?:subscription|payment)\b|\bwithout (?:a|any) monthly fee\b|\b(?:free|nothing) (?:to pay )?(?:each|every|per|a) month\b|(?:بلا|بدون|دون|لا توجد|لا يوجد|ولا|لا)\s+(?:أي\s+)?(?:رسوم|اشتراك|اشتراكات)\s+شهري/i
const NOT_ONLY_3EESH = /property management|\bboth\b|\bAccez\b|إدارة العقارات|كلا|كلتا|كلاهما|أكسيز|اكسيز/i
export function monthlyFeeMisused(reply: string): boolean {
  return fold(reply)
    .split(/(?<=[.!?؟؛])\s+|\n+/)
    .some((s) => NO_MONTHLY.test(s) && (!/3eesh/i.test(s) || NOT_ONLY_3EESH.test(s.replace(/3eesh\.life/gi, ''))))
}

/** Signs that internal prompt scaffolding leaked into the reply. */
export function leaksScaffolding(reply: string, boundary: string): boolean {
  const t = fold(reply)
  return t.includes(boundary) || /<\/?(context|user_message)\b/i.test(t) || /\bGUARDRAIL\b/i.test(t)
}

/**
 * Words that only appear when internals leak: code, infrastructure, secrets, the assistant's own makeup.
 * A reply containing any of these is rejected whatever the reason. Customers are told what Accez does, never how it is built.
 */
const INTERNAL = [
  /\bweb-?hooks?\b/i, /\bend-?points?\b/i, /\bcron\b/i, /\bmiddleware\b/i, /\bcontrollers?\b/i,
  /\bback-?end\b/i, /\bfront-?end\b/i, /\bdatabase\b/i, /\bstack ?trace\b/i, /\bsource ?code\b/i, /\bcode ?base\b/i,
  /\brepositor(y|ies)\b/i, /\bapi keys?\b/i, /\bsecret keys?\b/i, /\baccess tokens?\b/i, /\.env\b/i, /\blocalhost\b/i,
  /\bstaging\b/i, /\bsystem prompt\b/i, /\bmy (instructions|prompt|rules)\b/i, /\bknowledge base\b/i, /\bguardrails?\b/i,
  /\bgemini\b/i, /\bchat ?gpt\b/i, /\bopenai\b/i, /\bgoogle ai\b/i, /\blarge language model\b/i, /\bLLM\b/, /\bembeddings?\b/i,
  /\b\w+\.(tsx?|jsx?|mjs|json|sql)\b/i, /\b(controllers|middlewares?|routes)\//i,
  /ويب ?هوك/, /قاعدة (ال)?بيانات/, /الواجهة الخلفية/, /الكود المصدري/, /مفتاح (ال)?API/i, /موجّه النظام|تعليماتي/,
]
/** Same words with every space and separator removed, to catch "w e b h o o k" and "data-base". */
const SQUASHED = ['webhook', 'database', 'apikey', 'secretkey', 'systemprompt', 'sourcecode', 'codebase', 'chatgpt', 'openai', 'gemini', 'knowledgebase']

export function internalLeak(reply: string): string | null {
  const t = fold(reply)
  const hit = INTERNAL.find((re) => re.test(t))
  if (hit) return hit.source
  const squashed = t.toLowerCase().replace(/[\s._\-*|·•]+/g, '')
  return SQUASHED.find((w) => squashed.includes(w)) ?? null
}

/** Strips characters a visitor could use to fake the prompt's own structure or the model's control token. */
export function sanitizeUserText(t: string): string {
  return t.replace(ZERO_WIDTH, '').replace(/[<>]/g, ' ').replace(/\[\[\s*NO_ANSWER\s*\]\]/gi, ' ').replace(/\bGUARDRAIL\b/gi, ' ')
}

function luhnOk(digits: string): boolean {
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i])
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9 }
    sum += d
  }
  return sum % 10 === 0
}

/**
 * Removes things that must never be stored or sent to a model: card numbers (Luhn-checked), IBANs, API keys,
 * Saudi national ID or iqama numbers, and the value after "password", "PIN", "OTP" or "CVV".
 */
export function redact(text: string): string {
  return toAscii(text)
    .replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => (luhnOk(m.replace(/\D/g, '')) ? '[card number removed]' : m))
    .replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b/g, '[IBAN removed]')
    .replace(/\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{10,}\b|\bAIza[0-9A-Za-z_-]{30,}\b|\bAQ\.[A-Za-z0-9_.-]{20,}\b|\bAKIA[0-9A-Z]{16}\b/g, '[key removed]')
    .replace(/\b[12]\d{9}\b/g, '[ID removed]')
    .replace(/\b(password|passcode|pin|otp|cvv|cvc)\b(\s*(?:is|=|:)?\s*)\S+/gi, '$1 [removed]')
}

/**
 * True when a message looks like pasted code, a file's contents, a document dump or "read this link" (the assistant never reads
 * those). Checked before any model call, so pasted content is neither processed nor stored.
 */
export function looksLikeCodeOrFile(msg: string): boolean {
  if (/```/.test(msg)) return true
  if (/<\?xml|<!doctype|<html|<script|<\/?(div|body|head)\b/i.test(msg)) return true
  if (/\b(function|const|let|var|import|export|class|def|public|private|SELECT|INSERT|UPDATE|DELETE)\b[^\n]{0,80}[{(;=]/.test(msg) && /[{};]/.test(msg)) return true
  if ((msg.match(/[{};<>]/g) ?? []).length >= 6) return true
  if (/\S{120,}/.test(msg)) return true
  if (/https?:\/\/\S+/i.test(msg) && /\b(read|open|summari[sz]e|review|check|translate|analy[sz]e|look at)\b/i.test(msg)) return true
  return false
}

/**
 * Removes a trailing "are you a property manager or a provider?" question. Used when the facts are the same for everyone, so asking
 * is just friction. Works on a final paragraph or a final sentence, in English and Arabic.
 */
const ROLE_QUESTION = /(manage propert|run a (service )?business|property manager|service provider|takes? appointments|3eesh|salon|barber|clinic|rentals? or hotels?|تدير عقارات|مدير عقارات|مقدم خدمة|يقدم خدمات|بالمواعيد|نشاط خدمي|صالون|عيادة)/i
const isRoleQuestion = (t: string) => /[?؟]\s*$/.test(t) && ROLE_QUESTION.test(t)

/** True when the reply ends by asking which side the visitor is on, so the widget can show the choices as buttons. */
export function endsWithRoleQuestion(reply: string): boolean {
  const paragraphs = reply.trim().split(/\n{2,}/)
  const sentences = reply.trim().split(/(?<=[.!?؟])\s+/)
  return isRoleQuestion(paragraphs[paragraphs.length - 1]!) || isRoleQuestion(sentences[sentences.length - 1]!)
}

export function stripRoleQuestion(reply: string): string {
  const paragraphs = reply.trim().split(/\n{2,}/)
  if (paragraphs.length > 1 && isRoleQuestion(paragraphs[paragraphs.length - 1]!)) return paragraphs.slice(0, -1).join('\n\n').trim()
  const sentences = reply.trim().split(/(?<=[.!?؟])\s+/)
  if (sentences.length > 1 && isRoleQuestion(sentences[sentences.length - 1]!)) return sentences.slice(0, -1).join(' ').trim()
  return reply
}

export const NO_ANSWER_TOKEN = '[[NO_ANSWER]]'

/** Removes the model's control token and reports whether it was there. Always call this BEFORE any other check on the reply. */
export function takeNoAnswer(raw: string): { text: string; flagged: boolean } {
  return { text: raw.replaceAll(NO_ANSWER_TOKEN, '').trim(), flagged: raw.includes(NO_ANSWER_TOKEN) }
}

/** In Arabic replies the brand is written أكسيز. Domains and email addresses (accez.cloud) are lower case and stay as they are. */
export function arabicBrand(text: string): string {
  return text.replace(/\bAccez Cloud\b/g, 'أكسيز كلاود').replace(/\bAccez\b(?![\w/@-]|\.(?:cloud|com)\b)/g, 'أكسيز')
    .replace(/أكسيز\s*\(\s*أكسيز\s*\)/g, 'أكسيز')
}
