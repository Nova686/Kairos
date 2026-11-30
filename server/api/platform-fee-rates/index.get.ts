import { listPlatformFeeRates } from '../../domain/sales/platform-fee-rates-service'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  return listPlatformFeeRates(await useDatabase(), sessionUser.id)
})
