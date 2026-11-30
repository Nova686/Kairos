import type { StockItemStatus } from '~~/shared/stock/stock-item-status.ts'

export type GroupSelectionState = 'all' | 'some' | 'none'

export const describeGroupSelection = (unitIds: string[], selectedStockItemIds: string[]): GroupSelectionState => {
  const selectedUnitCount = unitIds.filter(unitId => selectedStockItemIds.includes(unitId)).length
  if (selectedUnitCount === 0) {
    return 'none'
  }
  return selectedUnitCount === unitIds.length ? 'all' : 'some'
}

export const toggleStockItemSelection = (selectedStockItemIds: string[], stockItemId: string): string[] =>
  selectedStockItemIds.includes(stockItemId)
    ? selectedStockItemIds.filter(selectedId => selectedId !== stockItemId)
    : [...selectedStockItemIds, stockItemId]

export const toggleGroupSelection = (selectedStockItemIds: string[], unitIds: string[]): string[] => {
  if (describeGroupSelection(unitIds, selectedStockItemIds) === 'all') {
    return selectedStockItemIds.filter(selectedId => !unitIds.includes(selectedId))
  }
  return [...selectedStockItemIds, ...unitIds.filter(unitId => !selectedStockItemIds.includes(unitId))]
}

export const keepShownSelection = (selectedStockItemIds: string[], shownStockItemIds: string[]): string[] =>
  selectedStockItemIds.filter(selectedId => shownStockItemIds.includes(selectedId))

export const canSellStockItems = (selectedStatuses: StockItemStatus[]): boolean =>
  selectedStatuses.length > 0 && selectedStatuses.every(status => status === 'in-stock')
