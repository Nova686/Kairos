import { latestCalendarDateAnywhere, pastOrPresentCalendarDateSchema } from '../../../shared/validation/past-or-present-calendar-date.ts'
import { markSaleDeliveredSchema } from '../../../shared/sales/sale-draft-schema.ts'
import { receiveStockItemSchema } from '../../../shared/stock/purchase-draft-schema.ts'

describe('latestCalendarDateAnywhere', () => {
  it('is the calendar date of the easternmost time zone', () => {
    expect(latestCalendarDateAnywhere(new Date('2026-11-30T09:59:59Z'))).toBe('2026-11-30')
    expect(latestCalendarDateAnywhere(new Date('2026-11-30T10:00:00Z'))).toBe('2026-12-01')
  })
})

describe('pastOrPresentCalendarDateSchema', () => {
  it('accepts a past date and refuses a date in the future', () => {
    expect(pastOrPresentCalendarDateSchema.safeParse('2026-11-05').success).toBe(true)
    expect(pastOrPresentCalendarDateSchema.safeParse('2999-01-01').success).toBe(false)
  })

  it('guards reception and delivery dates', () => {
    expect(receiveStockItemSchema.safeParse({ receivedOn: '2999-01-01' }).success).toBe(false)
    expect(markSaleDeliveredSchema.safeParse({ deliveredOn: '2999-01-01' }).success).toBe(false)
    expect(receiveStockItemSchema.safeParse({ receivedOn: '2026-11-05' }).success).toBe(true)
  })
})
