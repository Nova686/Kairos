import { defaultStockListMode, readStoredStockListMode, storeStockListMode, type StockListMode } from '~/utils/stock-list-mode'

const readBrowserStorage = (): Storage => window.localStorage

export const useStockListMode = () => {
  const listMode = ref<StockListMode>(defaultStockListMode)

  onMounted(() => {
    listMode.value = readStoredStockListMode(readBrowserStorage)
  })

  watch(listMode, (chosenListMode) => {
    storeStockListMode(readBrowserStorage, chosenListMode)
  })

  return { listMode }
}
