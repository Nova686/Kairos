import { describe, expect, it } from 'vitest'
import { formatEuros } from '../../../app/utils/format-euros.ts'
import {
  buildPlatformFeeRateDraft,
  describePlatformFeeRate,
  formatFeePercentInput,
  parseFeePercentInput,
} from '../../../app/utils/fee-rate-input.ts'

describe('parseFeePercentInput', () => {
  it.each([
    ['5', 500],
    ['5,5', 550],
    ['12.9 %', 1290],
    ['100', 10000],
    ['0', 0],
  ])('reads %s as %i basis points', (typedPercent, expectedBasisPoints) => {
    expect(parseFeePercentInput(typedPercent)).toBe(expectedBasisPoints)
  })

  it.each(['100,01', '-1', 'abc'])('refuses %s', (typedPercent) => {
    expect(parseFeePercentInput(typedPercent)).toBeNull()
  })
})

describe('formatFeePercentInput', () => {
  it('writes basis points back as a typed percentage', () => {
    expect(formatFeePercentInput(550)).toBe('5,5')
    expect(formatFeePercentInput(500)).toBe('5')
    expect(formatFeePercentInput(10000)).toBe('100')
  })
})

describe('describePlatformFeeRate', () => {
  it('shows the percentage, and the fixed fee when there is one', () => {
    expect(describePlatformFeeRate({ feeBasisPoints: 550, fixedFeeCents: 0 })).toBe('5,5 %')
    expect(describePlatformFeeRate({ feeBasisPoints: 500, fixedFeeCents: 70 })).toBe(`5 % + ${formatEuros(70)}`)
  })
})

describe('buildPlatformFeeRateDraft', () => {
  it('builds the rate, counting a blank amount as zero', () => {
    expect(buildPlatformFeeRateDraft({ platformText: ' Vinted ', feePercentText: '5', fixedFeeText: '' })).toEqual({
      platformFeeRateDraft: { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 0 },
      errorMessage: null,
    })
    expect(buildPlatformFeeRateDraft({ platformText: 'Discord', feePercentText: ' ', fixedFeeText: '0,70' })).toEqual({
      platformFeeRateDraft: { platform: 'Discord', feeBasisPoints: 0, fixedFeeCents: 70 },
      errorMessage: null,
    })
  })

  it.each([
    [{ platformText: '  ', feePercentText: '5', fixedFeeText: '' }, 'La plateforme est obligatoire.'],
    [{ platformText: 'Vinted', feePercentText: '150', fixedFeeText: '' }, 'La commission doit être un pourcentage entre 0 et 100.'],
    [{ platformText: 'Vinted', feePercentText: '5', fixedFeeText: 'x' }, 'Le montant fixe est invalide.'],
  ])('refuses %o', (rateTexts, expectedMessage) => {
    expect(buildPlatformFeeRateDraft(rateTexts)).toEqual({ platformFeeRateDraft: null, errorMessage: expectedMessage })
  })
})
