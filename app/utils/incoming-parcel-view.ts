export interface ParcelProductCount {
  productId: string
  productName: string
  unitCount: number
}

export const describeParcelProduct = (parcelProduct: ParcelProductCount): string =>
  parcelProduct.unitCount > 1 ? `${parcelProduct.productName} ×${parcelProduct.unitCount}` : parcelProduct.productName

export const describeParcelHeading = (sellerLabel: string | null): string =>
  sellerLabel === null ? 'Colis' : `Colis de ${sellerLabel}`
