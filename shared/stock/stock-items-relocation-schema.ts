import { z } from 'zod'

export const maximumRelocatedStockItemCount = 500

const hasDistinctIds = (stockItemIds: string[]): boolean => new Set(stockItemIds).size === stockItemIds.length

export const stockItemsRelocationSchema = z.object({
  stockItemIds: z
    .array(z.string().min(1))
    .min(1)
    .max(maximumRelocatedStockItemCount)
    .refine(hasDistinctIds, { message: 'Un exemplaire est sélectionné deux fois' }),
  locationId: z.string().min(1).nullable(),
}).strict()

export type StockItemsRelocation = z.infer<typeof stockItemsRelocationSchema>
