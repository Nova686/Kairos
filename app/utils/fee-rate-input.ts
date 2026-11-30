import { maximumFeeBasisPoints, type PlatformFeeRateDraft } from '~~/shared/sales/platform-fee-rate-schema.ts'
import { formatEuros, parseEuroInput } from './format-euros.ts'

const feePercentFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

export const parseFeePercentInput = (typedPercent: string): number | null => {
  const feeBasisPoints = parseEuroInput(typedPercent.replace('%', ''))
  return feeBasisPoints !== null && feeBasisPoints <= maximumFeeBasisPoints ? feeBasisPoints : null
}

export const formatFeePercentInput = (feeBasisPoints: number): string =>
  feePercentFormatter.format(feeBasisPoints / 100).replace(/\s/gu, '')

export const describePlatformFeeRate = (rate: Pick<PlatformFeeRateDraft, 'feeBasisPoints' | 'fixedFeeCents'>): string => {
  const percentPart = `${formatFeePercentInput(rate.feeBasisPoints)} %`
  return rate.fixedFeeCents > 0 ? `${percentPart} + ${formatEuros(rate.fixedFeeCents)}` : percentPart
}

export interface PlatformFeeRateTexts {
  platformText: string
  feePercentText: string
  fixedFeeText: string
}

export type PlatformFeeRateDraftOutcome =
  | { platformFeeRateDraft: PlatformFeeRateDraft, errorMessage: null }
  | { platformFeeRateDraft: null, errorMessage: string }

const rejectedDraft = (errorMessage: string): PlatformFeeRateDraftOutcome => ({ platformFeeRateDraft: null, errorMessage })

const amountOrZero = (typedAmount: string, parseAmount: (typedAmount: string) => number | null): number | null =>
  typedAmount.trim() === '' ? 0 : parseAmount(typedAmount)

export const buildPlatformFeeRateDraft = (rateTexts: PlatformFeeRateTexts): PlatformFeeRateDraftOutcome => {
  const platform = rateTexts.platformText.trim()
  if (platform === '') {
    return rejectedDraft('La plateforme est obligatoire.')
  }
  const feeBasisPoints = amountOrZero(rateTexts.feePercentText, parseFeePercentInput)
  if (feeBasisPoints === null) {
    return rejectedDraft('La commission doit être un pourcentage entre 0 et 100.')
  }
  const fixedFeeCents = amountOrZero(rateTexts.fixedFeeText, parseEuroInput)
  if (fixedFeeCents === null) {
    return rejectedDraft('Le montant fixe est invalide.')
  }
  return { platformFeeRateDraft: { platform, feeBasisPoints, fixedFeeCents }, errorMessage: null }
}
