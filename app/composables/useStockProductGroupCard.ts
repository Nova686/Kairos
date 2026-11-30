import type { StockItemListRow } from '~/composables/useStockItemList'
import type { StockProductGroup } from '~/utils/stock-product-groups'
import { describeGroupSelection } from '~/utils/stock-selection'

export const useStockProductGroupCard = (
  productGroup: () => StockProductGroup<StockItemListRow>,
  isSelecting: () => boolean,
  selectedStockItemIds: () => string[],
) => {
  const unitIds = computed(() => productGroup().units.map(unit => unit.id))
  const selectionState = computed(() => describeGroupSelection(unitIds.value, selectedStockItemIds()))
  const singleUnitLink = computed(() => {
    const [onlyUnit, ...otherUnits] = productGroup().units
    return isSelecting() || onlyUnit === undefined || otherUnits.length > 0 ? undefined : `/stock/${onlyUnit.id}`
  })

  return { unitIds, selectionState, singleUnitLink }
}
