import { z } from 'zod'
import { nonNegativeCentsSchema } from '../validation/cents.ts'

export const maximumFeeBasisPoints = 10_000

export const platformFeeRateDraftSchema = z.object({
  platform: z.string().trim().min(1).max(60),
  feeBasisPoints: z.number().int().min(0).max(maximumFeeBasisPoints),
  fixedFeeCents: nonNegativeCentsSchema,
})

export type PlatformFeeRateDraft = z.infer<typeof platformFeeRateDraftSchema>

export interface PlatformFeeRateRow extends PlatformFeeRateDraft {
  id: string
}
