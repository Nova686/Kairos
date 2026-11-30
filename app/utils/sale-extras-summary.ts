import { formatEuros, parseEuroInput } from './format-euros.ts'

export interface SaleExtrasTexts {
  platformFeesText: string
  packagingCostText: string
  shippingCostText: string
}

const positiveCentsOf = (amountText: string): number | null => {
  const cents = parseEuroInput(amountText)
  return cents !== null && cents > 0 ? cents : null
}

export const summarizeSaleExtras = (extrasTexts: SaleExtrasTexts): string => {
  const summaryParts = [
    { label: 'frais', cents: positiveCentsOf(extrasTexts.platformFeesText) },
    { label: 'emballage', cents: positiveCentsOf(extrasTexts.packagingCostText) },
    { label: 'port', cents: positiveCentsOf(extrasTexts.shippingCostText) },
  ]
    .filter((summaryPart): summaryPart is { label: string, cents: number } => summaryPart.cents !== null)
    .map(summaryPart => `${summaryPart.label} ${formatEuros(summaryPart.cents)}`)
  const summary = summaryParts.join(' · ')
  return summary.charAt(0).toUpperCase() + summary.slice(1)
}
