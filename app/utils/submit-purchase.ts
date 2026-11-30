import { allocateCents } from '~~/shared/money/allocate-cents.ts'
import { parseEuroInput } from './format-euros.ts'

export interface PurchaseSubmissionLine {
  productId: string
  condition: string
  isGraded: boolean
  gradingCompany: string
  grade: string
  certificateNumber: string
  locationId: string | null
  quantity: number
  unitPriceText: string
}

export interface PurchaseSubmissionInput {
  purchasedOn: string
  sellerLabel: string
  totalPriceText: string
  feesText: string
  isInTransit: boolean
  trackingReference: string
  advancedByPersonId: string | null
  advancedAmountText: string
  isPricedPerLine: boolean
  lines: PurchaseSubmissionLine[]
}

export interface SubmissionProgress {
  purchaseId: string | null
}

export type SendRequest = (path: string, options: { method: string, body: unknown }) => Promise<unknown>

export const isPurchaseRecorded = (progress: SubmissionProgress): boolean => progress.purchaseId !== null

const textOrNull = (text: string): string | null => (text.trim() === '' ? null : text.trim())

export const parseFeesCents = (feesText: string): number | null => (feesText.trim() === '' ? 0 : parseEuroInput(feesText))

export const expandLineUnits = <Line extends { quantity: number }>(lines: Line[]): Line[] =>
  lines.flatMap(line => Array.from({ length: line.quantity }, () => line))

export const sumLinePricesCents = (lines: PurchaseSubmissionLine[]): number | null => {
  const unitPricesCents = lines.map(line => parseEuroInput(line.unitPriceText))
  if (unitPricesCents.some(unitPriceCents => unitPriceCents === null)) {
    return null
  }
  return lines.reduce((sum, line, position) => sum + unitPricesCents[position]! * line.quantity, 0)
}

export const totalPriceCentsOf = (input: PurchaseSubmissionInput): number | null =>
  input.isPricedPerLine ? sumLinePricesCents(input.lines) : parseEuroInput(input.totalPriceText)

export const allocateUnitCostsCents = (unitPricesCents: number[], feesCents: number): number[] => {
  const feeSharesCents = allocateCents(feesCents, unitPricesCents)
  return unitPricesCents.map((unitPriceCents, position) => unitPriceCents + feeSharesCents[position]!)
}

export const validatePurchaseInput = (input: PurchaseSubmissionInput): string => {
  if (input.lines.length === 0) {
    return 'Ajoutez au moins un produit.'
  }
  const totalPriceCents = totalPriceCentsOf(input)
  if (totalPriceCents === null) {
    return input.isPricedPerLine ? 'Le prix d’une ligne est invalide.' : 'Le prix total est invalide.'
  }
  const feesCents = parseFeesCents(input.feesText)
  if (feesCents === null) {
    return 'Les frais sont invalides.'
  }
  if (input.advancedByPersonId !== null) {
    const advancedAmountCents = parseEuroInput(input.advancedAmountText)
    if (advancedAmountCents === null || advancedAmountCents === 0) {
      return 'Le montant avancé est invalide.'
    }
    if (advancedAmountCents > totalPriceCents + feesCents) {
      return 'Le montant avancé dépasse le coût de l’achat.'
    }
  }
  return ''
}

export const gradingFieldsOf = (line: PurchaseSubmissionLine) => ({
  gradingCompany: line.isGraded ? textOrNull(line.gradingCompany) : null,
  grade: line.isGraded ? textOrNull(line.grade) : null,
})

const toUnitBody = (line: PurchaseSubmissionLine, allocatedPurchaseCents: number | null) => ({
  productId: line.productId,
  condition: line.condition,
  ...gradingFieldsOf(line),
  certificateNumber: line.isGraded ? textOrNull(line.certificateNumber) : null,
  locationId: line.locationId,
  allocatedPurchaseCents,
})

const buildUnitBodies = (input: PurchaseSubmissionInput) => {
  const units = expandLineUnits(input.lines)
  if (!input.isPricedPerLine) {
    return units.map(unit => toUnitBody(unit, null))
  }
  const unitCostsCents = allocateUnitCostsCents(
    units.map(unit => parseEuroInput(unit.unitPriceText)!),
    parseFeesCents(input.feesText)!,
  )
  return units.map((unit, position) => toUnitBody(unit, unitCostsCents[position]!))
}

export const submitPurchaseWithAdvance = async (
  sendRequest: SendRequest,
  input: PurchaseSubmissionInput,
  progress: SubmissionProgress,
): Promise<void> => {
  if (progress.purchaseId === null) {
    const createdPurchase = await sendRequest('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: input.purchasedOn,
        sellerLabel: textOrNull(input.sellerLabel),
        totalPriceCents: totalPriceCentsOf(input),
        feesCents: parseFeesCents(input.feesText),
        trackingReference: input.isInTransit ? textOrNull(input.trackingReference) : null,
        inTransit: input.isInTransit,
        lines: buildUnitBodies(input),
      },
    }) as { purchase: { id: string } }
    progress.purchaseId = createdPurchase.purchase.id
  }
  if (input.advancedByPersonId !== null) {
    await sendRequest('/api/debts', {
      method: 'POST',
      body: {
        personId: input.advancedByPersonId,
        amountCents: parseEuroInput(input.advancedAmountText),
        direction: 'i-owe',
        reason: 'Achat avancé',
        purchaseId: progress.purchaseId,
        createdOn: input.purchasedOn,
      },
    })
  }
}
