import { deletePlatformFeeRate } from '../../domain/sales/platform-fee-rates-service'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  await deletePlatformFeeRate(await useDatabase(), sessionUser.id, getRouterParam(event, 'id') ?? '')
  setResponseStatus(event, 204)
  return null
})
