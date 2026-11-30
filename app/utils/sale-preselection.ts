export const salePreselectionQueryParameter = 'exemplaires'

export const buildSaleCreationPath = (stockItemIds: string[]): string =>
  `/ventes/nouvelle?${salePreselectionQueryParameter}=${stockItemIds.map(encodeURIComponent).join(',')}`

export const readPreselectedStockItemIds = (queryValue: unknown, inStockItemIds: string[]): string[] => {
  const queryValues = Array.isArray(queryValue) ? queryValue : [queryValue]
  const requestedIds = queryValues
    .filter((candidate): candidate is string => typeof candidate === 'string')
    .flatMap(joinedIds => joinedIds.split(','))
    .map(stockItemId => stockItemId.trim())
  const inStockIds = new Set(inStockItemIds)
  return [...new Set(requestedIds)].filter(stockItemId => inStockIds.has(stockItemId))
}
