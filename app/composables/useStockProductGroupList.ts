import type { StockItemListRow } from '~/composables/useStockItemList'
import type { StockProductGroup } from '~/utils/stock-product-groups'
import { describeGroupSelection, type GroupSelectionState } from '~/utils/stock-selection'

type ListedProductGroup = StockProductGroup<StockItemListRow>

export const useStockProductGroupList = (selectedStockItemIds: () => string[]) => {
  const expandedProductIds = ref<string[]>([])

  const isProductGroupExpanded = (productId: string): boolean => expandedProductIds.value.includes(productId)

  const toggleProductGroup = (productId: string) => {
    expandedProductIds.value = isProductGroupExpanded(productId)
      ? expandedProductIds.value.filter(expandedProductId => expandedProductId !== productId)
      : [...expandedProductIds.value, productId]
  }

  const unitIdsOf = (productGroup: ListedProductGroup): string[] => productGroup.units.map(unit => unit.id)

  const selectionStateOf = (productGroup: ListedProductGroup): GroupSelectionState =>
    describeGroupSelection(unitIdsOf(productGroup), selectedStockItemIds())

  return { expandedProductIds, isProductGroupExpanded, toggleProductGroup, unitIdsOf, selectionStateOf }
}
