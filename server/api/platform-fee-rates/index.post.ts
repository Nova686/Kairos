import { platformFeeRateDraftSchema } from '../../../shared/sales/platform-fee-rate-schema'
import { savePlatformFeeRate } from '../../domain/sales/platform-fee-rates-service'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  const platformFeeRateDraft = await readBodyOr422(event, platformFeeRateDraftSchema)
  return savePlatformFeeRate(await useDatabase(), sessionUser.id, platformFeeRateDraft)
})
