import { describe, expect, it } from 'vitest'
import { describePurchaseCancellation, describeSaleCancellation } from '../../../app/utils/cancellation-warnings.ts'

describe('describePurchaseCancellation', () => {
  it('names the deleted items, the unsettled debts and the refusal cases', () => {
    expect(describePurchaseCancellation(3)).toBe(
      'Cet achat et ses 3 exemplaires seront supprimés, ainsi que les dettes non soldées liées à cet achat ou à ses exemplaires. L’annulation est refusée si un exemplaire est vendu ou si une dette liée est soldée.',
    )
  })

  it('speaks of a single item in the singular', () => {
    expect(describePurchaseCancellation(1)).toMatch(/^Cet achat et son exemplaire seront supprimés,/)
  })
})

describe('describeSaleCancellation', () => {
  it('names the items back in stock, the unsettled debts and the refusal case', () => {
    expect(describeSaleCancellation(2)).toBe(
      'Cette vente sera supprimée. Ses 2 exemplaires repasseront en stock et les dettes non soldées liées à cette vente seront supprimées. L’annulation est refusée si une dette liée est soldée.',
    )
  })

  it('speaks of a single item in the singular', () => {
    expect(describeSaleCancellation(1)).toContain('Son exemplaire repassera en stock')
  })
})
