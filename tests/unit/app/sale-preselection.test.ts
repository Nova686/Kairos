import { describe, expect, it } from 'vitest'
import { buildSaleCreationPath, readPreselectedStockItemIds } from '../../../app/utils/sale-preselection.ts'

describe('readPreselectedStockItemIds', () => {
  it('keeps the requested ids still in stock, in the requested order, once each', () => {
    expect(readPreselectedStockItemIds(' b, sold ,a,b', ['a', 'b', 'c'])).toEqual(['b', 'a'])
  })

  it('reads a repeated query parameter', () => {
    expect(readPreselectedStockItemIds(['a', 'c,b'], ['a', 'b', 'c'])).toEqual(['a', 'c', 'b'])
  })

  it.each([undefined, null, '', ',', 42])('selects nothing for %o', (queryValue) => {
    expect(readPreselectedStockItemIds(queryValue, ['a'])).toEqual([])
  })
})

describe('buildSaleCreationPath', () => {
  it('links the sale form with the given stock items preselected', () => {
    expect(buildSaleCreationPath(['a', 'b'])).toBe('/ventes/nouvelle?exemplaires=a,b')
  })

  it('reads back as the same selection', () => {
    const saleCreationUrl = new URL(buildSaleCreationPath(['a', 'b']), 'https://kairos.test')

    expect(readPreselectedStockItemIds(saleCreationUrl.searchParams.get('exemplaires'), ['a', 'b'])).toEqual(['a', 'b'])
  })
})
