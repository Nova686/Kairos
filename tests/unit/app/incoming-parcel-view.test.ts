import { describeParcelHeading, describeParcelProduct } from '../../../app/utils/incoming-parcel-view.ts'

describe('describeParcelProduct', () => {
  it('adds the unit count when the parcel holds several units of the product', () => {
    expect(describeParcelProduct({ productId: 'product-1', productName: 'ETB Zygarde', unitCount: 3 })).toBe('ETB Zygarde ×3')
  })

  it('names a single unit alone', () => {
    expect(describeParcelProduct({ productId: 'product-1', productName: 'Display', unitCount: 1 })).toBe('Display')
  })
})

describe('describeParcelHeading', () => {
  it('names the seller when known', () => {
    expect(describeParcelHeading('Boutique du coin')).toBe('Colis de Boutique du coin')
    expect(describeParcelHeading(null)).toBe('Colis')
  })
})
