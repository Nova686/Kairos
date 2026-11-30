import type { StockItemRow } from '~~/shared/stock/stock-item-row'

export const useSaleStockPicker = (availableStockItems: Ref<StockItemRow[]>) => {
  const route = useRoute()
  const chosenStockItemIds = ref<string[] | null>(null)
  const pickerSearchText = ref('')

  const selectedStockItemIds = computed<string[]>({
    get: () => chosenStockItemIds.value ?? readPreselectedStockItemIds(
      route.query[salePreselectionQueryParameter],
      availableStockItems.value.map(stockItem => stockItem.id),
    ),
    set: (stockItemIds) => {
      chosenStockItemIds.value = stockItemIds
    },
  })

  const saleStockGroups = computed(() => groupStockItemsForSale(availableStockItems.value))

  const chosenSaleStockGroups = computed(() => listChosenSaleStockGroups(saleStockGroups.value, selectedStockItemIds.value))

  const pickableGroupOptions = computed(() =>
    listPickableSaleStockGroups(saleStockGroups.value, selectedStockItemIds.value).map(pickableGroup => ({
      value: pickableGroup.group.groupKey,
      title: pickableGroup.group.title,
      subtitle: `${pickableGroup.remainingCount} en stock`,
    })),
  )

  const findGroup = (groupKey: string) => saleStockGroups.value.find(group => group.groupKey === groupKey)

  const updateSelectionOfGroup = (groupKey: string, selectionChange: typeof addOldestUnitOfGroup) => {
    const group = findGroup(groupKey)
    if (group !== undefined) {
      selectedStockItemIds.value = selectionChange(selectedStockItemIds.value, group)
    }
  }

  const addUnitOfGroup = (groupKey: string) => updateSelectionOfGroup(groupKey, addOldestUnitOfGroup)

  const removeUnitOfGroup = (groupKey: string) => updateSelectionOfGroup(groupKey, removeLatestUnitOfGroup)

  const removeGroup = (groupKey: string) => updateSelectionOfGroup(groupKey, removeAllUnitsOfGroup)

  const pickGroup = (groupKey: string | null) => {
    if (groupKey !== null) {
      addUnitOfGroup(groupKey)
    }
    pickerSearchText.value = ''
  }

  return {
    selectedStockItemIds,
    chosenSaleStockGroups,
    pickableGroupOptions,
    pickerSearchText,
    pickGroup,
    addUnitOfGroup,
    removeUnitOfGroup,
    removeGroup,
  }
}
