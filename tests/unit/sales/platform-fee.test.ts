import {
  computePlatformFeeCents,
  findPlatformFeeRate,
  mergePlatformSuggestions,
  normalizePlatformName,
} from '../../../shared/sales/platform-fee.ts'
import { platformFeeRateDraftSchema } from '../../../shared/sales/platform-fee-rate-schema.ts'

const vintedRate = { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 70 }
const ebayRate = { platform: 'eBay', feeBasisPoints: 1290, fixedFeeCents: 0 }

describe('computePlatformFeeCents', () => {
  it.each([
    [2000, vintedRate, 170],
    [1999, vintedRate, 170],
    [1990, vintedRate, 170],
    [1989, vintedRate, 169],
    [0, vintedRate, 70],
    [3333, ebayRate, 430],
    [5000, { feeBasisPoints: 0, fixedFeeCents: 0 }, 0],
  ])('charges %i cents at %o as %i cents, rounding the percentage to the nearest cent', (totalPriceCents, rate, expectedFeeCents) => {
    expect(computePlatformFeeCents(totalPriceCents, rate)).toBe(expectedFeeCents)
  })
})

describe('findPlatformFeeRate', () => {
  it('matches the platform whatever its case and surrounding spaces', () => {
    expect(findPlatformFeeRate([vintedRate, ebayRate], '  VINTED ')).toBe(vintedRate)
    expect(findPlatformFeeRate([vintedRate, ebayRate], 'ebay')).toBe(ebayRate)
  })

  it('finds nothing for an unknown, blank or missing platform', () => {
    expect(findPlatformFeeRate([vintedRate], 'Leboncoin')).toBeNull()
    expect(findPlatformFeeRate([{ ...vintedRate, platform: ' ' }], '  ')).toBeNull()
    expect(findPlatformFeeRate([vintedRate], null)).toBeNull()
  })
})

describe('normalizePlatformName', () => {
  it('trims and lowers the case', () => {
    expect(normalizePlatformName('  Main Propre ')).toBe('main propre')
  })
})

describe('mergePlatformSuggestions', () => {
  it('puts saved platforms first and drops a default already saved under another case', () => {
    expect(mergePlatformSuggestions(['vinted', 'Discord'], ['Vinted', 'eBay', 'EBAY'])).toEqual(['vinted', 'Discord', 'eBay'])
  })
})

describe('platformFeeRateDraftSchema', () => {
  it('trims the platform and accepts a rate between 0 and 100 %', () => {
    expect(platformFeeRateDraftSchema.parse({ platform: ' Vinted ', feeBasisPoints: 10000, fixedFeeCents: 0 }))
      .toEqual({ platform: 'Vinted', feeBasisPoints: 10000, fixedFeeCents: 0 })
  })

  it.each([
    { platform: '  ', feeBasisPoints: 500, fixedFeeCents: 0 },
    { platform: 'Vinted', feeBasisPoints: 10001, fixedFeeCents: 0 },
    { platform: 'Vinted', feeBasisPoints: 5.5, fixedFeeCents: 0 },
    { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: -1 },
  ])('rejects %o', (invalidDraft) => {
    expect(platformFeeRateDraftSchema.safeParse(invalidDraft).success).toBe(false)
  })
})
