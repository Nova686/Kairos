import { describe, expect, it } from 'vitest'
import {
  addOldestUnitOfGroup,
  groupStockItemsForSale,
  listChosenSaleStockGroups,
  listPickableSaleStockGroups,
  removeAllUnitsOfGroup,
  removeLatestUnitOfGroup,
} from '../../../app/utils/sale-stock-groups.ts'

const buildGroupedStockItem = (overrides: Partial<Parameters<typeof groupStockItemsForSale>[0][number]> & { id: string }) => ({
  productId: 'display',
  productName: 'Display Zygarde',
  condition: 'sealed-new',
  gradingCompany: null,
  grade: null,
  certificateNumber: null,
  purchasedOn: '2026-11-02',
  createdAt: '2026-11-02T10:00:00.000Z',
  ...overrides,
})

const displayStock = [
  buildGroupedStockItem({ id: 'display-recent', purchasedOn: '2026-11-20' }),
  buildGroupedStockItem({ id: 'display-oldest', purchasedOn: '2026-11-01', createdAt: '2026-11-01T09:00:00.000Z' }),
  buildGroupedStockItem({ id: 'display-same-day-later', purchasedOn: '2026-11-01', createdAt: '2026-11-01T12:00:00.000Z' }),
  buildGroupedStockItem({ id: 'display-damaged', condition: 'sealed-damaged-box' }),
]

const gradedStock = [
  buildGroupedStockItem({ id: 'pikachu-a', productId: 'pikachu', productName: 'Pikachu', condition: 'graded', gradingCompany: 'PCA', grade: '10', certificateNumber: '111' }),
  buildGroupedStockItem({ id: 'pikachu-b', productId: 'pikachu', productName: 'Pikachu', condition: 'graded', gradingCompany: 'PCA', grade: '10', certificateNumber: null }),
]

describe('groupStockItemsForSale', () => {
  it('gathers the units of a product in the same condition, oldest purchase first', () => {
    const [damagedGroup, sealedGroup] = groupStockItemsForSale(displayStock)

    expect(damagedGroup).toEqual({ groupKey: 'display|sealed-damaged-box', title: 'Display Zygarde · neuf boîte abîmée', stockItemIds: ['display-damaged'] })
    expect(sealedGroup).toEqual({
      groupKey: 'display|sealed-new',
      title: 'Display Zygarde · neuf scellé',
      stockItemIds: ['display-oldest', 'display-same-day-later', 'display-recent'],
    })
  })

  it('keeps each graded unit apart, named after its company, grade and certificate', () => {
    expect(groupStockItemsForSale(gradedStock)).toEqual([
      { groupKey: 'unit|pikachu-b', title: 'Pikachu · PCA 10', stockItemIds: ['pikachu-b'] },
      { groupKey: 'unit|pikachu-a', title: 'Pikachu · PCA 10 · n° 111', stockItemIds: ['pikachu-a'] },
    ])
  })
})

describe('selecting units of a group', () => {
  const [, sealedGroup] = groupStockItemsForSale(displayStock)

  it('adds the oldest unit not yet selected, and nothing once the group is exhausted', () => {
    const oneUnit = addOldestUnitOfGroup([], sealedGroup!)
    const twoUnits = addOldestUnitOfGroup(oneUnit, sealedGroup!)
    const allUnits = addOldestUnitOfGroup(addOldestUnitOfGroup(twoUnits, sealedGroup!), sealedGroup!)

    expect(oneUnit).toEqual(['display-oldest'])
    expect(twoUnits).toEqual(['display-oldest', 'display-same-day-later'])
    expect(allUnits).toEqual(['display-oldest', 'display-same-day-later', 'display-recent'])
  })

  it('removes the unit of the group selected last and leaves the others', () => {
    expect(removeLatestUnitOfGroup(['display-recent', 'display-damaged', 'display-oldest'], sealedGroup!))
      .toEqual(['display-recent', 'display-damaged'])
    expect(removeLatestUnitOfGroup(['display-damaged'], sealedGroup!)).toEqual(['display-damaged'])
  })

  it('removes every unit of the group at once', () => {
    expect(removeAllUnitsOfGroup(['display-recent', 'display-damaged', 'display-oldest'], sealedGroup!)).toEqual(['display-damaged'])
  })
})

describe('listChosenSaleStockGroups', () => {
  it('counts the selected units of each group in the order groups were first chosen, ignoring unknown ids', () => {
    const groups = groupStockItemsForSale([...displayStock, ...gradedStock])

    const chosenGroups = listChosenSaleStockGroups(groups, ['pikachu-a', 'display-recent', 'gone', 'display-oldest'])

    expect(chosenGroups.map(chosenGroup => [chosenGroup.group.groupKey, chosenGroup.selectedCount])).toEqual([
      ['unit|pikachu-a', 1],
      ['display|sealed-new', 2],
    ])
  })
})

describe('listPickableSaleStockGroups', () => {
  it('offers the groups that still have units left, with how many remain', () => {
    const groups = groupStockItemsForSale([...displayStock, ...gradedStock])

    const pickableGroups = listPickableSaleStockGroups(groups, ['pikachu-a', 'display-damaged', 'display-oldest'])

    expect(pickableGroups.map(pickableGroup => [pickableGroup.group.groupKey, pickableGroup.remainingCount])).toEqual([
      ['display|sealed-new', 2],
      ['unit|pikachu-b', 1],
    ])
  })
})
