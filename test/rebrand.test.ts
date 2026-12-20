import { describe, expect, it } from 'vitest'
import { bannedPhrase, endsWithRoleQuestion, monthlyFeeMisused, ungroundedNumbers } from '../src/guard.js'
import { TEXT, everyVariant, teamFor3eesh, textFor } from '../src/prompts.js'

// Owner ruling D-29 (8 December 2026): the service provider solution is now 3eesh.life.
describe('3eesh.life rebrand: replies that must be rejected', () => {
  const bad = [
    'You can sign up at provider.accez.cloud/sp/signup.',
    'Sign in on the Accez service provider portal.',
    'The service provider portal has a Team page.',
    'Customers find you on the Accez marketplace.',
    'The Starter plan costs SAR 75 per month.',
    'Growth costs SAR 184 per month.',
    'The Pro plan costs SAR 300 per month.',
    'The plans are Free, Starter and Growth.',
    'Starter is SAR 75 a month.',
    '3eesh.life is built for salons and barbers.',
    'It is made specifically for clinics.',
    'Any service business such as a salon, spa or clinic can join.',
    'It works for salons, barbers and spas.',
    'منصة مناسبة للأنشطة مثل الصالونات والعيادات.',
    'يمكن لصالون أو عيادة الانضمام.',
    'The Free plan includes up to 10 staff and 20 services.',
    'On Free you can add 5 team members.',
    '3eesh.life sends automatic reminders to your customers.',
    'Customers are sent appointment reminders automatically.',
    'ترسل المنصة تذكيرًا تلقائيًا لعملائك قبل الموعد.',
  ]
  for (const reply of bad) it(`rejects: ${reply}`, () => expect(bannedPhrase(reply)).not.toBeNull())
})

describe('3eesh.life rebrand: correct replies that must pass', () => {
  const good = [
    '3eesh.life is the booking platform and marketplace for service businesses, any business that takes appointments.',
    'Yes. If your salon takes appointments, it can list on 3eesh.life.',
    'Start at the 3eesh.life partner portal: https://partners.3eesh.life/sp/login',
    '3eesh.life is free to join, with no monthly fee and no plans.',
    'There is no Growth plan: every business gets the same 3eesh.life, with no limits on staff or services.',
    'Accez property management is free to join, with no plans to buy and no limits on properties or units.',
    'Guests receive a check-in reminder email before arrival.',
    'Accez sends a check-in reminder before arrival.',
    'Booking confirmations go to the customer by email.',
    'There is no Starter plan or Pro plan on 3eesh.life, and no other plans either.',
    'There is no Free, Growth, Starter or Pro plan to choose.',
    '3eesh.life is a product of Cloud Valley LLC, a company registered in Saudi Arabia.',
    'الانضمام إلى 3eesh.life مجاني، بلا رسوم شهرية وبلا باقات.',
  ]
  for (const reply of good) it(`allows: ${reply}`, () => expect(bannedPhrase(reply)).toBeNull())
})

describe('which-side question wording', () => {
  it('recognises the new plain-words question as a role question', () => {
    expect(endsWithRoleQuestion('Which of these best describes you: managing properties, or running a business that takes appointments (3eesh.life)?')).toBe(true)
  })
})

describe('the brand name is not a number', () => {
  it('does not treat the 3 in 3eesh.life as an ungrounded number', () => {
    expect(ungroundedNumbers('Hi! I can help with Accez or 3eesh.life.', 'hi')).toEqual([])
  })
  it('still catches a real number next to the brand', () => {
    expect(ungroundedNumbers('3eesh.life Growth costs SAR 99.', 'hi')).toEqual(['99'])
  })
})

describe('the 1% platform fee (owner ruling D-31, 19 Dec 2026)', () => {
  const ok = [
    '3eesh.life takes a 1% platform fee on every booking a customer makes through 3eesh.life, whether the customer pays online or at the venue.',
    'Accez property management takes a 1% platform fee on every unit reservation and every service booking paid through Accez.',
    'Accez property management syncs with Airbnb, Booking.com and Expedia only through the optional channel manager add-on, at SAR 112.50 a month (USD 30).',
    'Customers can choose a team member and make the booking recurring.',
    'This suits walk-in or phone bookings.',
    'The 1% is the same for every business and every account, with no special or individual rates.',
    'Bookings you mark as cancelled or as a no show, where you keep nothing, are not billed.',
    'Accez property management is free to join, with no plans to buy, a 1% platform fee on bookings paid through Accez, and sync with Airbnb, Booking.com and Expedia through the add-on.',
    'تملك شركة كلاود فالي منصة 3eesh.life.',
    'A SAR 200 booking paid online has a platform fee of SAR 2, deducted from the payout.',
    'If SAR 100 is refunded, the fee drops to SAR 1.',
    'The 1% platform fee is separate from any payment processing fees that apply. Processing fees depend on the provider (Stripe or Tap), the payment method and the merchant agreement.',
    'The optional channel manager add-on costs SAR 112.50 a month (USD 30).',
    'All prices include VAT where it applies.',
    'Both solutions are free to join, so you can sign up and start straight away.',
    'تُحتسب رسوم منصة 1% على كل حجز يتم عبر 3eesh.life، سواء دفع العميل عبر الإنترنت أو في مقر نشاطك.',
    'رسوم المنصة 1% منفصلة عن أي رسوم لمعالجة الدفع.',
  ]
  for (const r of ok) it(`allows: ${r}`, () => expect(bannedPhrase(r)).toBeNull())
  const bad = [
    'There is a 5% fee on every booking.',
    'Growth charges 3.5% commission.',
    '3eesh.life takes a 1% commission.',
    'نأخذ عمولة 1% على كل حجز.',
    'The fee is 10% on a new client\'s first booking.',
    'The Free plan fee is 15% on the first booking.',
    'The fee applies only to a new client\'s first marketplace booking.',
    'Direct bookings have no fee.',
    'رسوم على أول حجز لعميل جديد فقط.',
    'Free costs SAR 0 and Growth costs SAR 185 per month.',
    'خطة النمو بسعر 185 ريال شهريًا.',
    'The Basic plan is SAR 40 per month and Professional is SAR 150 per month.',
    'The Free property management plan includes 1 property, 5 units, 5 residents and 2 staff.',
    'You can have 10 work orders per month.',
    'Upgrade to the Professional plan for more channels.',
    'Growth includes unlimited staff and services, promo codes and priority listing.',
    'The fee is 1% plus a 3% fee on venue payments.',
    'The fee is capped at SAR 300.',
    'Accez has a 14-day free trial.',
    'The first 1,000 customers get a discount.',
    'The bank fee is 1%.',
    'Card processing is included in the 1%.',
    'The 1% includes 15% VAT.',
    'رسوم البنك 1%.',
    // Owner ruling 20 Dec 2026: nothing about tips, Airbnb, Booking.com or Expedia reservations, or bookings the business adds itself and the fee.
    'Reservations from Airbnb, Booking.com or Expedia carry no Accez platform fee, because those channels collect the payment.',
    'There is no platform fee on Airbnb reservations.',
    'Tips are not subject to the 1% platform fee and pass to you in full.',
    'The platform fee is not charged on tips.',
    'الإكرامية لا تخضع لرسوم المنصة.',
    'Bookings you add yourself, for example a phone or walk in booking, carry no platform fee.',
    'Walk-in bookings have no fee.',
    'تملك شركة وادي السحاب منصة 3eesh.life.',
  ]
  for (const r of bad) it(`rejects: ${r}`, () => expect(bannedPhrase(r)).not.toBeNull())
})

describe('3eesh.life pages speak for 3eesh.life', () => {
  it('every fixed reply on a 3eesh.life page names the 3eesh.life team, never Accez', () => {
    for (const lang of ['en', 'ar'] as const) {
      const all = Object.values(textFor(lang, '3eesh')).join('\n')
      expect(all).not.toMatch(/Accez|أكسيز/)
      expect(textFor(lang, '3eesh').handoff).toContain('3eesh.life')
    }
    expect(textFor('en', '3eesh').handoff).toBe('Happy to connect you with the 3eesh.life team. Share a few details below and someone will follow up with you.')
  })
  it('other pages keep the Accez wording', () => {
    expect(textFor('en').handoff).toContain('Accez team')
    expect(textFor('en', 'accez')).toEqual(TEXT.en)
  })
  it('a model reply that says "the Accez team" is corrected on a 3eesh.life page', () => {
    expect(teamFor3eesh('The Accez team will help. Ask the Accez team, or Accez Cloud team.')).toBe('The 3eesh.life team will help. Ask the 3eesh.life team, or 3eesh.life team.')
    expect(teamFor3eesh('سيتواصل معك فريق أكسيز قريبًا')).toBe('سيتواصل معك فريق 3eesh.life قريبًا')
    expect(teamFor3eesh('Accez property management is a separate solution.')).toBe('Accez property management is a separate solution.')
  })
  it('lead offers are recognised in both wordings', () => {
    expect(everyVariant('handoff')).toEqual(expect.arrayContaining([TEXT.en.handoff, textFor('en', '3eesh').handoff, textFor('ar', '3eesh').handoff]))
  })
})

describe('"no monthly fee" only about 3eesh.life (owner sheet D-32, 20 Dec 2026)', () => {
  it('rejects it about property management or both solutions', () => {
    for (const bad of [
      'Joining is free with no monthly fee, and a 1% platform fee applies to bookings.',
      'Accez property management is free to join with no monthly fee.',
      'Both Accez and 3eesh.life are free to join, with no monthly fee.',
      'نظام أكسيز لإدارة العقارات مجاني وبلا رسوم شهرية.',
    ]) expect(monthlyFeeMisused(bad), bad).toBe(true)
  })
  it('allows it about 3eesh.life, and "no plans to buy" about property management', () => {
    for (const ok of [
      '3eesh.life is free to join with no monthly fee, and it has no plans or tiers.',
      'منصة 3eesh.life مجانية الانضمام وبلا رسوم شهرية وبلا باقات.',
      'Accez property management is free to join, with no plans to buy. 3eesh.life has no monthly fee.',
      'The channel manager add-on costs SAR 112.50 a month.',
    ]) expect(monthlyFeeMisused(ok), ok).toBe(false)
  })
})

describe('no trial or discount talk, not even a denial (owner sheet D-32, 20 Dec 2026)', () => {
  it('rejects trial and discount statements about our pricing', () => {
    for (const bad of [
      'There is no time-limited trial, because both are free to join.',
      'There is no free trial and no discount.',
      'Accez does not offer discounts on the platform fee.',
      'You can start a free trial today.',
      'There is no discount for paying yearly.',
      'لا توجد فترة تجريبية لأن الانضمام مجاني.',
      'لا توجد خصومات على رسوم المنصة.',
    ]) expect(bannedPhrase(bad), bad).not.toBeNull()
  })
  it('keeps promo codes and loyalty answers, and the free-to-join answer', () => {
    for (const ok of [
      'Both are free to join, so you can sign up and start straight away.',
      'Promo codes are discount codes a 3eesh.life business can give its clients.',
      'Customers can redeem their points at checkout for a discount.',
      'منصة 3eesh.life مجانية الانضمام، ويمكنك التسجيل والبدء مباشرة.',
    ]) expect(bannedPhrase(ok), ok).toBeNull()
  })
})

describe('fixed free-to-join answer for trial or discount questions', () => {
  it('passes every guard and never mentions a trial or discount', () => {
    for (const lang of ['en', 'ar'] as const) {
      for (const product of ['accez', '3eesh'] as const) {
        const t = textFor(lang, product).freeToJoin
        expect(bannedPhrase(t), t).toBeNull()
        expect(monthlyFeeMisused(t), t).toBe(false)
        expect(t).not.toMatch(/trial|discount|تجريبي|تجربة|خصم|تخفيض|185|3\.5|5%|(?<![\d.])3%/i)
        expect(t).toMatch(/1%/)
      }
    }
    expect(textFor('en', '3eesh').freeToJoin).not.toMatch(/Accez/)
  })
})

describe('never anything about tips (owner sheet D-32)', () => {
  it('rejects any tips statement, including across "3eesh.life"', () => {
    for (const bad of [
      'رسوم منصة 3eesh.life تطبق فقط على قيمة الحجز ولا تُحتسب على الإكرامية.',
      'Tips are not subject to platform fees and pass to you in full.',
      'Customers can add a tip when they book.',
      'لا، الإكراميات لا تخضع لرسوم المنصة.',
    ]) expect(bannedPhrase(bad), bad).not.toBeNull()
  })
})
