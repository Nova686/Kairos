import type { StockItemRow } from '../../shared/stock/stock-item-row.ts'
import { describeStockItemCondition } from './describe-stock-item-condition.ts'

export interface SaleStockGroup {
  groupKey: string
  title: string
  stockItemIds: string[]
}

export interface ChosenSaleStockGroup {
  group: SaleStockGroup
  selectedCount: number
}

export interface PickableSaleStockGroup {
  group: SaleStockGroup
  remainingCount: number
}

type GroupedStockItem = Pick<
  StockItemRow,
  'id' | 'productId' | 'productName' | 'condition' | 'gradingCompany' | 'grade' | 'certificateNumber' | 'purchasedOn' | 'createdAt'
>

const isGradedUnit = (stockItem: GroupedStockItem): boolean => stockItem.gradingCompany !== null && stockItem.grade !== null

const groupKeyOf = (stockItem: GroupedStockItem): string =>
  isGradedUnit(stockItem) ? `unit|${stockItem.id}` : `${stockItem.productId}|${stockItem.condition}`

const groupTitleOf = (stockItem: GroupedStockItem): string => {
  const conditionTitle = describeStockItemCondition(stockItem.condition, stockItem.gradingCompany, stockItem.grade)
  const certificateTitle = isGradedUnit(stockItem) && stockItem.certificateNumber !== null
    ? ` · n° ${stockItem.certificateNumber}`
    : ''
  return `${stockItem.productName} · ${conditionTitle}${certificateTitle}`
}

const compareOldestFirst = (left: GroupedStockItem, right: GroupedStockItem): number =>
  left.purchasedOn.localeCompare(right.purchasedOn)
  || left.createdAt.localeCompare(right.createdAt)
  || left.id.localeCompare(right.id)

export const groupStockItemsForSale = (stockItems: GroupedStockItem[]): SaleStockGroup[] => {
  const groupsByKey = new Map<string, SaleStockGroup>()
  for (const stockItem of [...stockItems].sort(compareOldestFirst)) {
    const groupKey = groupKeyOf(stockItem)
    const existingGroup = groupsByKey.get(groupKey)
    if (existingGroup === undefined) {
      groupsByKey.set(groupKey, { groupKey, title: groupTitleOf(stockItem), stockItemIds: [stockItem.id] })
    }
    else {
      existingGroup.stockItemIds.push(stockItem.id)
    }
  }
  return [...groupsByKey.values()].sort((left, right) => left.title.localeCompare(right.title, 'fr'))
}

export const addOldestUnitOfGroup = (selectedStockItemIds: string[], group: SaleStockGroup): string[] => {
  const oldestUnselectedId = group.stockItemIds.find(stockItemId => !selectedStockItemIds.includes(stockItemId))
  return oldestUnselectedId === undefined ? selectedStockItemIds : [...selectedStockItemIds, oldestUnselectedId]
}

export const removeLatestUnitOfGroup = (selectedStockItemIds: string[], group: SaleStockGroup): string[] => {
  const latestSelectedIndex = selectedStockItemIds.findLastIndex(stockItemId => group.stockItemIds.includes(stockItemId))
  return latestSelectedIndex === -1
    ? selectedStockItemIds
    : selectedStockItemIds.filter((_, selectedIndex) => selectedIndex !== latestSelectedIndex)
}

export const removeAllUnitsOfGroup = (selectedStockItemIds: string[], group: SaleStockGroup): string[] =>
  selectedStockItemIds.filter(stockItemId => !group.stockItemIds.includes(stockItemId))

export const listChosenSaleStockGroups = (
  groups: SaleStockGroup[],
  selectedStockItemIds: string[],
): ChosenSaleStockGroup[] => {
  const groupByStockItemId = new Map(groups.flatMap(group => group.stockItemIds.map(stockItemId => [stockItemId, group] as const)))
  const chosenGroupsByKey = new Map<string, ChosenSaleStockGroup>()
  for (const stockItemId of selectedStockItemIds) {
    const group = groupByStockItemId.get(stockItemId)
    if (group === undefined) {
      continue
    }
    const chosenGroup = chosenGroupsByKey.get(group.groupKey)
    if (chosenGroup === undefined) {
      chosenGroupsByKey.set(group.groupKey, { group, selectedCount: 1 })
    }
    else {
      chosenGroup.selectedCount += 1
    }
  }
  return [...chosenGroupsByKey.values()]
}

export const listPickableSaleStockGroups = (
  groups: SaleStockGroup[],
  selectedStockItemIds: string[],
): PickableSaleStockGroup[] =>
  groups
    .map(group => ({
      group,
      remainingCount: group.stockItemIds.filter(stockItemId => !selectedStockItemIds.includes(stockItemId)).length,
    }))
    .filter(pickableGroup => pickableGroup.remainingCount > 0)
