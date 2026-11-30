import { parseEuroInput } from './format-euros.ts'
import { expandLineUnits, gradingFieldsOf, parseFeesCents, type PurchaseSubmissionLine } from './submit-purchase.ts'

export interface KeyedSubmissionLine extends PurchaseSubmissionLine {
  lineKey: number
}

export interface AllocationPreviewBody {
  totalPriceCents: number
  feesCents: number
  lines: { productId: string, condition: string, gradingCompany: string | null, grade: string | null }[]
}

export interface AllocationPreviewRequest {
  body: AllocationPreviewBody
  unitLineKeys: number[]
}

export const buildAllocationPreviewRequest = (
  lines: KeyedSubmissionLine[],
  totalPriceText: string,
  feesText: string,
): AllocationPreviewRequest | null => {
  if (lines.length === 0 || totalPriceText.trim() === '') {
    return null
  }
  const totalPriceCents = parseEuroInput(totalPriceText)
  const feesCents = parseFeesCents(feesText)
  if (totalPriceCents === null || feesCents === null) {
    return null
  }
  const units = expandLineUnits(lines)
  return {
    body: {
      totalPriceCents,
      feesCents,
      lines: units.map(unit => ({ productId: unit.productId, condition: unit.condition, ...gradingFieldsOf(unit) })),
    },
    unitLineKeys: units.map(unit => unit.lineKey),
  }
}

export const firstUnitCostByLineKey = (
  unitLineKeys: number[],
  allocatedPurchaseCents: number[],
): Record<number, number> => {
  const unitCostsByLineKey: Record<number, number> = {}
  unitLineKeys.forEach((lineKey, position) => {
    if (unitCostsByLineKey[lineKey] === undefined && allocatedPurchaseCents[position] !== undefined) {
      unitCostsByLineKey[lineKey] = allocatedPurchaseCents[position]
    }
  })
  return unitCostsByLineKey
}
