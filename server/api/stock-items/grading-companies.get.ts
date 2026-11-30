import { listGradingCompanies } from '../../domain/stock/stock-items-service'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  return listGradingCompanies(await useDatabase(), sessionUser.id)
})
