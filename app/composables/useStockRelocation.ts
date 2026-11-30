export const useStockRelocation = (selectedStockItemIds: () => string[], afterRelocation: () => Promise<unknown>) => {
  const sendRequest = $fetch as (path: string, options: { method: string, body: unknown }) => Promise<unknown>
  const isLocationDialogOpen = ref(false)
  const chosenLocationId = ref<string | null>(null)
  const isRelocating = ref(false)
  const relocationErrorMessage = ref('')

  const openLocationDialog = () => {
    chosenLocationId.value = null
    relocationErrorMessage.value = ''
    isLocationDialogOpen.value = true
  }

  const relocateSelection = async () => {
    isRelocating.value = true
    relocationErrorMessage.value = ''
    try {
      await sendRequest('/api/stock-items', {
        method: 'PATCH',
        body: { stockItemIds: selectedStockItemIds(), locationId: chosenLocationId.value },
      })
      isLocationDialogOpen.value = false
      await afterRelocation()
    }
    catch (failure) {
      relocationErrorMessage.value = describeRequestFailure(failure)
    }
    finally {
      isRelocating.value = false
    }
  }

  return {
    isLocationDialogOpen,
    chosenLocationId,
    isRelocating,
    relocationErrorMessage,
    openLocationDialog,
    relocateSelection,
  }
}
