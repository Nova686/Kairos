import { computePlatformFeeCents, findPlatformFeeRate, mergePlatformSuggestions } from '~~/shared/sales/platform-fee'
import type { PlatformFeeRateRow } from '~~/shared/sales/platform-fee-rate-schema'

const euroInputOrBlank = (cents: number | null): string => cents === null ? '' : formatEuroInput(cents)

const useTypedOrSuggestedAmount = (suggestedCents: Ref<number | null>) => {
  const typedText = ref<string | null>(null)
  return computed<string>({
    get: () => typedText.value ?? euroInputOrBlank(suggestedCents.value),
    set: (amountText) => {
      typedText.value = amountText
    },
  })
}

export const useSaleFeeDefaults = (platform: Ref<string | null>, totalPriceText: Ref<string>) => {
  const { data: fetchedPlatformFeeRates } = useFetch<PlatformFeeRateRow[]>('/api/platform-fee-rates', { default: () => [] })
  const { data: latestPackagingCost } = useFetch<{ packagingCostCents: number | null }>('/api/sales/latest-packaging-cost')
  const platformFeeRates = computed<PlatformFeeRateRow[]>(() => fetchedPlatformFeeRates.value ?? [])

  const suggestedPlatformFeesCents = computed<number | null>(() => {
    const platformFeeRate = findPlatformFeeRate(platformFeeRates.value, platform.value)
    const totalPriceCents = parseEuroInput(totalPriceText.value)
    return platformFeeRate === null || totalPriceCents === null
      ? null
      : computePlatformFeeCents(totalPriceCents, platformFeeRate)
  })

  const suggestedPackagingCostCents = computed<number | null>(() => {
    const packagingCostCents = latestPackagingCost.value?.packagingCostCents ?? null
    return packagingCostCents !== null && packagingCostCents > 0 ? packagingCostCents : null
  })

  const platformFeesText = useTypedOrSuggestedAmount(suggestedPlatformFeesCents)
  const packagingCostText = useTypedOrSuggestedAmount(suggestedPackagingCostCents)

  const platformChoices = computed(() =>
    mergePlatformSuggestions(platformFeeRates.value.map(platformFeeRate => platformFeeRate.platform), platformSuggestions),
  )

  return { platformFeesText, packagingCostText, platformChoices }
}
