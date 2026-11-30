import { maximumFeeBasisPoints, type PlatformFeeRateDraft } from './platform-fee-rate-schema.ts'

export const normalizePlatformName = (platform: string): string => platform.trim().toLowerCase()

export const findPlatformFeeRate = <TRate extends { platform: string }>(
  rates: TRate[],
  platform: string | null,
): TRate | null => {
  const wantedPlatform = normalizePlatformName(platform ?? '')
  if (wantedPlatform === '') {
    return null
  }
  return rates.find(rate => normalizePlatformName(rate.platform) === wantedPlatform) ?? null
}

export const computePlatformFeeCents = (
  totalPriceCents: number,
  rate: Pick<PlatformFeeRateDraft, 'feeBasisPoints' | 'fixedFeeCents'>,
): number => Math.round((totalPriceCents * rate.feeBasisPoints) / maximumFeeBasisPoints) + rate.fixedFeeCents

export const mergePlatformSuggestions = (savedPlatforms: string[], defaultPlatforms: string[]): string[] => {
  const seenPlatforms = new Set<string>()
  return [...savedPlatforms, ...defaultPlatforms].filter((platform) => {
    const normalizedPlatform = normalizePlatformName(platform)
    if (normalizedPlatform === '' || seenPlatforms.has(normalizedPlatform)) {
      return false
    }
    seenPlatforms.add(normalizedPlatform)
    return true
  })
}
