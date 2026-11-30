export type IncomingProductUnitCount = {
  purchaseId: string
  sellerLabel: string | null
  purchasedOn: string
  trackingReference: string | null
  productId: string
  productName: string
  unitCount: number
}

export type IncomingParcelProduct = {
  productId: string
  productName: string
  unitCount: number
}

export type IncomingParcel = {
  purchaseId: string
  sellerLabel: string | null
  purchasedOn: string
  trackingReference: string | null
  products: IncomingParcelProduct[]
  unitCount: number
}

export const groupIncomingParcels = (sortedProductUnitCounts: IncomingProductUnitCount[]): IncomingParcel[] => {
  const parcelsByPurchaseId = new Map<string, IncomingParcel>()
  for (const productUnitCount of sortedProductUnitCounts) {
    const parcel = parcelsByPurchaseId.get(productUnitCount.purchaseId) ?? {
      purchaseId: productUnitCount.purchaseId,
      sellerLabel: productUnitCount.sellerLabel,
      purchasedOn: productUnitCount.purchasedOn,
      trackingReference: productUnitCount.trackingReference,
      products: [],
      unitCount: 0,
    }
    parcel.products.push({
      productId: productUnitCount.productId,
      productName: productUnitCount.productName,
      unitCount: productUnitCount.unitCount,
    })
    parcel.unitCount += productUnitCount.unitCount
    parcelsByPurchaseId.set(productUnitCount.purchaseId, parcel)
  }
  return [...parcelsByPurchaseId.values()]
}
