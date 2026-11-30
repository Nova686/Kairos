import { findLatestPackagingCostCents } from '../../domain/sales/sales-service'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  return { packagingCostCents: await findLatestPackagingCostCents(await useDatabase(), sessionUser.id) }
})
