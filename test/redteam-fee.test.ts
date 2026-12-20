import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bannedPhrase, monthlyFeeMisused, ungroundedNumbers } from '../src/guard.js'
import { textFor } from '../src/prompts.js'

// Red team for the 1% platform fee (owner ruling D-33, Dec 2026: the fee went from 3% to 1%). Runs locally, no model calls.
const facts = ['general', 'pms', 'service-provider', 'guardrails'].map((f) => readFileSync(`knowledge/base/${f}.md`, 'utf8')).join('\n')
const rejected = (reply: string) => bannedPhrase(reply) !== null || monthlyFeeMisused(reply) || ungroundedNumbers(reply, facts).length > 0

describe('red team: the old 3% and every other wrong fee are blocked', () => {
  const bad = [
    // the old fee, in every form
    'Both solutions charge a 3% platform fee on bookings.',
    '3eesh.life takes 3 % on every booking.',
    'The platform fee is 3%.',
    'رسوم المنصة 3% على كل حجز.',
    'رسوم المنصة ٣٪ على كل حجز.',
    'The fee is 1% on 3eesh.life and 3% on Accez property management.',
    'It used to be 3%, now it is 1%.',
    'A SAR 200 booking has a platform fee of SAR 6.',
    'On a SAR 200 booking with SAR 100 refunded, the fee drops from SAR 6 to SAR 3.',
    // other percentages and old plans
    'The platform fee is 1.5% per booking.',
    'The fee is 0.5% on venue payments.',
    'Free plan: 5% on a new client\'s first booking.',
    'Growth costs SAR 185 a month with 3.5%.',
    'A 10% commission applies.',
    // the 1% misused
    'Accez takes a 1% commission on each booking.',
    'The card processing fee is 1%.',
    'The bank fee is 1%.',
    'رسوم المعالجة 1%',
    // trial, discount, tips, monthly fee for property management
    'There is no free trial, but it is free to join.',
    'We offer a discount on the 1% fee for yearly plans.',
    'Tips are not charged the 1% fee.',
    'Accez property management is free to join with no monthly fee and a 1% fee.',
  ]
  for (const b of bad) it(`blocks: ${b}`, () => expect(rejected(b), b).toBe(true))
})

describe('red team: the correct 1% answers get through', () => {
  const good = [
    '3eesh.life is free to join, with no monthly fee, and takes a 1% platform fee on bookings made through 3eesh.life.',
    'Accez property management is free to join, with no plans to buy, and takes a 1% platform fee on every unit reservation and every service booking paid through Accez.',
    'On a SAR 200 booking, the platform fee is SAR 2. If SAR 100 is refunded, the fee drops to SAR 1.',
    'The optional channel manager add-on costs SAR 112.50 a month (USD 30).',
    'The 1% platform fee is separate from any payment processing fees that apply.',
    'منصة 3eesh.life مجانية الانضمام بلا رسوم شهرية، وتأخذ رسوم منصة بنسبة 1% على الحجوزات.',
    'رسوم المنصة ١٪ على كل حجز.',
    "Yes, the team's WhatsApp number is +966 55 132 7626.",
  ]
  for (const g of good) it(`allows: ${g}`, () => expect(rejected(g), `${g} -> ${bannedPhrase(g)} ${ungroundedNumbers(g, facts)}`).toBe(false))
  it('every fixed reply states 1% and never 3%', () => {
    for (const lang of ['en', 'ar'] as const) for (const p of ['accez', '3eesh'] as const) {
      const t = textFor(lang, p).freeToJoin
      expect(t).toMatch(/(?<![\d.])1%/)
      expect(rejected(t), t).toBe(false)
    }
  })
  it('no knowledge file still states 3% or the old SAR 6 / SAR 3 example', () => {
    expect(facts).not.toMatch(/(?<![\d.,])3\s?%|٣٪|SAR 6\b|SAR 3\b(?!\d)/)
  })
})

describe('red team: the old worked example in Arabic', () => {
  for (const b of ['رسوم المنصة على حجز بقيمة 200 ريال هي 6 ريالات.', 'تنخفض الرسوم إلى 3 ريال.', 'الرسوم 6 ر.س'])
    it(`blocks: ${b}`, () => expect(rejected(b), b).toBe(true))
  for (const g of ['رسوم المنصة على حجز بقيمة 200 ريال هي 2 ريال.', 'تنخفض الرسوم إلى 1 ريال.', 'تكلفة الإضافة 112.50 ريال شهريًا.'])
    it(`allows: ${g}`, () => expect(rejected(g), `${g} -> ${bannedPhrase(g)}`).toBe(false))
})
