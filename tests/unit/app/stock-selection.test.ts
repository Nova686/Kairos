import { describe, expect, it } from 'vitest'
import {
  canSellStockItems,
  describeGroupSelection,
  keepShownSelection,
  toggleGroupSelection,
  toggleStockItemSelection,
} from '../../../app/utils/stock-selection.ts'

describe('describeGroupSelection', () => {
  it('tells whether none, some or all units of a group are selected', () => {
    expect(describeGroupSelection(['a', 'b'], ['c'])).toBe('none')
    expect(describeGroupSelection(['a', 'b'], ['b', 'c'])).toBe('some')
    expect(describeGroupSelection(['a', 'b'], ['b', 'a'])).toBe('all')
  })
})

describe('toggleStockItemSelection', () => {
  it('adds an unselected item and removes a selected one', () => {
    expect(toggleStockItemSelection(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleStockItemSelection(['a', 'b'], 'a')).toEqual(['b'])
  })
})

describe('toggleGroupSelection', () => {
  it('selects the missing units of a partly selected group without duplicating the others', () => {
    expect(toggleGroupSelection(['x', 'a'], ['a', 'b', 'c'])).toEqual(['x', 'a', 'b', 'c'])
  })

  it('unselects every unit of a fully selected group and keeps the other selections', () => {
    expect(toggleGroupSelection(['x', 'a', 'b'], ['a', 'b'])).toEqual(['x'])
  })
})

describe('keepShownSelection', () => {
  it('drops the selected items no longer shown', () => {
    expect(keepShownSelection(['a', 'b', 'c'], ['c', 'a', 'd'])).toEqual(['a', 'c'])
  })
})

describe('canSellStockItems', () => {
  it('allows the sale only when every selected item is in stock', () => {
    expect(canSellStockItems(['in-stock', 'in-stock'])).toBe(true)
    expect(canSellStockItems(['in-stock', 'in-transit'])).toBe(false)
    expect(canSellStockItems(['sold'])).toBe(false)
    expect(canSellStockItems([])).toBe(false)
  })
})
