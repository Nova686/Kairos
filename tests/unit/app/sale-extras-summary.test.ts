import { describe, expect, it } from 'vitest'
import { formatEuros } from '../../../app/utils/format-euros.ts'
import { summarizeSaleExtras } from '../../../app/utils/sale-extras-summary.ts'

describe('summarizeSaleExtras', () => {
  it('lists every extra amount above zero, starting with a capital', () => {
    expect(summarizeSaleExtras({ platformFeesText: '1,20', packagingCostText: '0,50', shippingCostText: '4' }))
      .toBe(`Frais ${formatEuros(120)} · emballage ${formatEuros(50)} · port ${formatEuros(400)}`)
  })

  it('leaves out blank, zero and invalid amounts', () => {
    expect(summarizeSaleExtras({ platformFeesText: '', packagingCostText: '0,50', shippingCostText: '0' }))
      .toBe(`Emballage ${formatEuros(50)}`)
    expect(summarizeSaleExtras({ platformFeesText: 'abc', packagingCostText: '', shippingCostText: '' })).toBe('')
  })
})
