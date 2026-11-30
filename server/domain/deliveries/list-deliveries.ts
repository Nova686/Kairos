import { and, asc, count, eq } from 'drizzle-orm'
import type { KairosDatabase } from '../../database/open-database.ts'
import { products, purchases, saleItems, sales, stockItems } from '../../database/schema/index.ts'
import { groupIncomingParcels, type IncomingParcel } from './group-incoming-parcels.ts'

export type OutgoingDelivery = {
  saleId: string
  productNames: string[]
  trackingReference: string | null
  soldOn: string
}

export type Deliveries = {
  incoming: IncomingParcel[]
  outgoing: OutgoingDelivery[]
}

export const listDeliveries = async (database: KairosDatabase, ownerId: string): Promise<Deliveries> => {
  const incomingProductUnitCounts = await database
    .select({
      purchaseId: purchases.id,
      sellerLabel: purchases.sellerLabel,
      purchasedOn: purchases.purchasedOn,
      trackingReference: purchases.trackingReference,
      productId: products.id,
      productName: products.name,
      unitCount: count(),
    })
    .from(stockItems)
    .innerJoin(products, eq(products.id, stockItems.productId))
    .innerJoin(purchases, eq(purchases.id, stockItems.purchaseId))
    .where(and(eq(stockItems.ownerId, ownerId), eq(stockItems.status, 'in-transit')))
    .groupBy(purchases.id, products.id)
    .orderBy(asc(purchases.purchasedOn), asc(purchases.createdAt), asc(purchases.id), asc(products.name), asc(products.id))

  const outgoingRows = await database
    .select({
      saleId: sales.id,
      productName: products.name,
      trackingReference: sales.trackingReference,
      soldOn: sales.soldOn,
    })
    .from(sales)
    .innerJoin(saleItems, eq(saleItems.saleId, sales.id))
    .innerJoin(stockItems, eq(stockItems.id, saleItems.stockItemId))
    .innerJoin(products, eq(products.id, stockItems.productId))
    .where(and(eq(sales.ownerId, ownerId), eq(stockItems.status, 'sold-in-transit')))
    .orderBy(asc(sales.soldOn), asc(sales.id), asc(products.name))

  const outgoingBySaleId = new Map<string, OutgoingDelivery>()
  for (const outgoingRow of outgoingRows) {
    const outgoingDelivery = outgoingBySaleId.get(outgoingRow.saleId) ?? {
      saleId: outgoingRow.saleId,
      productNames: [],
      trackingReference: outgoingRow.trackingReference,
      soldOn: outgoingRow.soldOn,
    }
    outgoingDelivery.productNames.push(outgoingRow.productName)
    outgoingBySaleId.set(outgoingRow.saleId, outgoingDelivery)
  }

  return { incoming: groupIncomingParcels(incomingProductUnitCounts), outgoing: [...outgoingBySaleId.values()] }
}
