import {
  maximumRelocatedStockItemCount,
  stockItemsRelocationSchema,
} from '../../../shared/stock/stock-items-relocation-schema.ts'

const stockItemIdsOfCount = (stockItemCount: number): string[] =>
  Array.from({ length: stockItemCount }, (_, stockItemIndex) => `item-${stockItemIndex}`)

describe('stockItemsRelocationSchema', () => {
  it('accepts distinct items with a location or without one', () => {
    expect(stockItemsRelocationSchema.safeParse({ stockItemIds: ['a', 'b'], locationId: 'cellar' }).success).toBe(true)
    expect(stockItemsRelocationSchema.safeParse({ stockItemIds: ['a'], locationId: null }).success).toBe(true)
  })

  it('accepts the maximum number of items and refuses one more', () => {
    const atMaximum = stockItemIdsOfCount(maximumRelocatedStockItemCount)
    const overMaximum = stockItemIdsOfCount(maximumRelocatedStockItemCount + 1)

    expect(stockItemsRelocationSchema.safeParse({ stockItemIds: atMaximum, locationId: null }).success).toBe(true)
    expect(stockItemsRelocationSchema.safeParse({ stockItemIds: overMaximum, locationId: null }).success).toBe(false)
  })

  it.each([
    { stockItemIds: [], locationId: null },
    { stockItemIds: ['a', 'a'], locationId: null },
    { stockItemIds: [''], locationId: null },
    { stockItemIds: ['a'] },
    { stockItemIds: ['a'], locationId: '' },
    { stockItemIds: ['a'], locationId: null, status: 'sold' },
  ])('refuses %o', (relocation) => {
    expect(stockItemsRelocationSchema.safeParse(relocation).success).toBe(false)
  })
})
