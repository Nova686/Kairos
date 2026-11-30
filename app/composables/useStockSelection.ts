import type { StockItemListRow } from '~/composables/useStockItemList'
import { buildSaleCreationPath } from '~/utils/sale-preselection'
import {
  canSellStockItems,
  keepShownSelection,
  toggleGroupSelection,
  toggleStockItemSelection,
} from '~/utils/stock-selection'

export const useStockSelection = (listRows: () => StockItemListRow[]) => {
  const isSelecting = ref(false)
  const selectedStockItemIds = ref<string[]>([])

  const selectedRows = computed(() => listRows().filter(listRow => selectedStockItemIds.value.includes(listRow.id)))
  const selectedCount = computed(() => selectedStockItemIds.value.length)
  const canSellSelection = computed(() => canSellStockItems(selectedRows.value.map(selectedRow => selectedRow.status)))
  const saleCreationPath = computed(() => buildSaleCreationPath(selectedStockItemIds.value))

  watch(() => listRows().map(listRow => listRow.id), (shownStockItemIds) => {
    selectedStockItemIds.value = keepShownSelection(selectedStockItemIds.value, shownStockItemIds)
  })

  const startSelecting = () => {
    isSelecting.value = true
  }

  const stopSelecting = () => {
    isSelecting.value = false
    selectedStockItemIds.value = []
  }

  const toggleStockItem = (stockItemId: string) => {
    selectedStockItemIds.value = toggleStockItemSelection(selectedStockItemIds.value, stockItemId)
  }

  const toggleGroup = (unitIds: string[]) => {
    selectedStockItemIds.value = toggleGroupSelection(selectedStockItemIds.value, unitIds)
  }

  return {
    isSelecting,
    selectedStockItemIds,
    selectedCount,
    canSellSelection,
    saleCreationPath,
    startSelecting,
    stopSelecting,
    toggleStockItem,
    toggleGroup,
  }
}
