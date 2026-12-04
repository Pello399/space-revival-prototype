import { describe, expect, it } from 'vitest'
import { assistantReply, QUICK_REPLIES, welcome } from './assistant'
import { PERMIT_DISCLAIMER } from './permits'

/** Guardrails from the handoff: no final permit advice, big bookings go to a person, Arabic in Arabic. */
describe('assistantReply', () => {
  it('says it is AI in its first message, in English and Arabic', () => {
    expect(welcome('en').text[0]).toMatch(/AI assistant/)
    expect(welcome('ar').text[0]).toContain('الذكاء الاصطناعي')
    for (const t of [...welcome('en').text, ...welcome('ar').text]) expect(t).not.toContain('!')
  })

  it('never gives final permit advice, in English or Arabic', () => {
    const en = assistantReply('Is the space licensed?')
    expect(en.text).toContain(PERMIT_DISCLAIMER)
    const ar = assistantReply('هل المكان مرخص؟')
    expect(ar.lang).toBe('ar')
    expect(ar.text.join(' ')).toContain('ليست استشارة نهائية')
  })

  it('hands larger bookings and requests for a person to a coordinator', () => {
    expect(assistantReply('Event for 150 guests').handoff).toBe(true)
    expect(assistantReply('Can I talk to a person?').handoff).toBe(true)
    expect(assistantReply('حفلة لـ 120 ضيف').handoff).toBe(true)
    expect(assistantReply('Workshop for 20 people in Dammam').handoff).toBeUndefined()
  })

  it('shows example spaces in the city asked for', () => {
    const r = assistantReply('Spaces in Khobar this weekend?')
    expect(r.spaces?.length).toBeGreaterThan(0)
    expect(r.spaces?.[0].detail).toContain('Al Khobar')
    const ar = assistantReply('أماكن في الدمام')
    expect(ar.lang).toBe('ar')
    expect(ar.spaces?.[0].detail).toContain('Dammam')
  })

  it('answers every quick reply with something other than the fallback', () => {
    for (const q of QUICK_REPLIES) expect(assistantReply(q).text[0]).not.toMatch(/scripted demo, so I only know|نسخة تجريبية بردود جاهزة، فأعرف/)
  })

  it('falls back politely on anything else', () => {
    expect(assistantReply('what is the meaning of life').text[0]).toMatch(/scripted demo/)
  })

  it('offers offline demo actions for booking, date changes, and asking the owner', () => {
    const book = assistantReply('Book the Rakah Warehouse on Thursday', { today: new Date('2026-12-01T10:00:00Z') })
    expect(book.action).toMatchObject({ kind: 'startBooking', spaceId: 'rakah-warehouse' })

    const move = assistantReply('Move my booking to Friday', { draftSpaceId: 'rakah-warehouse', today: new Date('2026-12-01T10:00:00Z') })
    expect(move.action).toMatchObject({ kind: 'setDate' })

    const owner = assistantReply('Ask the owner for early set-up', { draftSpaceId: 'rakah-warehouse' })
    expect(owner.action).toMatchObject({ kind: 'askOwner', spaceId: 'rakah-warehouse' })
  })
})
