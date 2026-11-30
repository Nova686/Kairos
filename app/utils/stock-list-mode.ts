export type StockListMode = 'by-product' | 'by-unit'

export const defaultStockListMode: StockListMode = 'by-product'

export const stockListModeStorageKey = 'kairos:stock-list-mode'

export const stockListModeOptions: { value: StockListMode, title: string }[] = [
  { value: 'by-product', title: 'Par produit' },
  { value: 'by-unit', title: 'Par exemplaire' },
]

type ModeStorage = Pick<Storage, 'getItem' | 'setItem'>

const isStockListMode = (storedMode: unknown): storedMode is StockListMode =>
  stockListModeOptions.some(modeOption => modeOption.value === storedMode)

export const readStoredStockListMode = (readStorage: () => ModeStorage): StockListMode => {
  try {
    const storedMode = readStorage().getItem(stockListModeStorageKey)
    return isStockListMode(storedMode) ? storedMode : defaultStockListMode
  }
  catch {
    return defaultStockListMode
  }
}

export const storeStockListMode = (readStorage: () => ModeStorage, listMode: StockListMode): boolean => {
  try {
    readStorage().setItem(stockListModeStorageKey, listMode)
    return true
  }
  catch {
    return false
  }
}
