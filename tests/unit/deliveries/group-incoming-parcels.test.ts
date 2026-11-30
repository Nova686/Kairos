import { groupIncomingParcels, type IncomingProductUnitCount } from '../../../server/domain/deliveries/group-incoming-parcels.ts'

const productUnitCount = (overrides: Partial<IncomingProductUnitCount>): IncomingProductUnitCount => ({
  purchaseId: 'purchase-1',
  sellerLabel: 'Boutique',
  purchasedOn: '2026-11-02',
  trackingReference: 'LP1',
  productId: 'product-1',
  productName: 'ETB Zygarde',
  unitCount: 1,
  ...overrides,
})

describe('groupIncomingParcels', () => {
  it('gathers the products of one purchase into a single parcel and sums its units', () => {
    const parcels = groupIncomingParcels([
      productUnitCount({ productId: 'product-1', productName: 'Coffret Aquali', unitCount: 1 }),
      productUnitCount({ productId: 'product-2', productName: 'ETB Zygarde', unitCount: 3 }),
    ])

    expect(parcels).toEqual([{
      purchaseId: 'purchase-1',
      sellerLabel: 'Boutique',
      purchasedOn: '2026-11-02',
      trackingReference: 'LP1',
      products: [
        { productId: 'product-1', productName: 'Coffret Aquali', unitCount: 1 },
        { productId: 'product-2', productName: 'ETB Zygarde', unitCount: 3 },
      ],
      unitCount: 4,
    }])
  })

  it('keeps one parcel per purchase in the given order', () => {
    const parcels = groupIncomingParcels([
      productUnitCount({ purchaseId: 'purchase-1', purchasedOn: '2026-11-01' }),
      productUnitCount({ purchaseId: 'purchase-2', purchasedOn: '2026-11-03', sellerLabel: null, trackingReference: null }),
      productUnitCount({ purchaseId: 'purchase-1', productId: 'product-2', productName: 'Display', unitCount: 2 }),
    ])

    expect(parcels.map(parcel => [parcel.purchaseId, parcel.unitCount])).toEqual([['purchase-1', 3], ['purchase-2', 1]])
    expect(parcels[1]).toMatchObject({ sellerLabel: null, trackingReference: null })
  })

  it('answers no parcel without in-transit units', () => {
    expect(groupIncomingParcels([])).toEqual([])
  })
})
