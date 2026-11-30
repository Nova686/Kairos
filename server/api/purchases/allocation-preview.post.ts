import { previewPurchaseAllocations } from '../../domain/stock/purchases-service'
import { purchaseAllocationPreviewSchema } from '../../../shared/stock/purchase-draft-schema'

export default defineEventHandler(async (event) => {
  await requireSessionUser(event)
  const allocationPreviewDraft = await readBodyOr422(event, purchaseAllocationPreviewSchema)
  return { allocatedPurchaseCents: await previewPurchaseAllocations(await useDatabase(), allocationPreviewDraft) }
})
