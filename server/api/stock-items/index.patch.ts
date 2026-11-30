import { relocateStockItems } from '../../domain/stock/stock-items-service'
import { stockItemsRelocationSchema } from '../../../shared/stock/stock-items-relocation-schema'

export default defineEventHandler(async (event) => {
  const sessionUser = await requireSessionUser(event)
  const relocation = await readBodyOr422(event, stockItemsRelocationSchema)
  return relocateStockItems(await useDatabase(), sessionUser.id, relocation.stockItemIds, relocation.locationId)
})
